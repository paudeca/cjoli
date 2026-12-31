using cjoli.Server.Dtos;
using cjoli.Server.Exceptions;
using cjoli.Server.Extensions;
using cjoli.Server.Models;
using cjoli.Server.Services.Rules;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using System.Collections.Concurrent;
using System.Data;
using System.Diagnostics;
using System.Text.Json;

namespace cjoli.Server.Services
{

    // the time and the place of a match before a change
    public record ScheduledMatch(int Id, DateTime Time, string? Location);

    public class CJoliService
    {
        private readonly EstimateService _estimateService;
        private readonly ServerService _serverService;
        private readonly UserService _userService;
        private readonly PushService _pushService;
        private readonly IServiceProvider _service;
        private readonly ILogger<CJoliService> _logger;
        private readonly IMemoryCache _memoryCache;
        private readonly IConfiguration _configuration;
        private readonly ConcurrentDictionary<string, SemaphoreSlim> locks = new ConcurrentDictionary<string, SemaphoreSlim>();
        public TimeSpan LockTimeout { get; set; } = TimeSpan.FromSeconds(10);


        private readonly Dictionary<string, IRule> _rules = new Dictionary<string, IRule>();

        public CJoliService(
            EstimateService estimateService,
            ServerService serverService,
            UserService userService,
            PushService pushService,
            IServiceProvider service,
            ILogger<CJoliService> logger,
            IMemoryCache memoryCache,
            IConfiguration configuration
         )
        {
            _estimateService = estimateService;
            _serverService = serverService;
            _userService = userService;
            _pushService = pushService;
            _service = service;
            _logger = logger;
            _memoryCache = memoryCache;
            _configuration = configuration;

            _rules.Add("simple", new SimpleRule(this));
            _rules.Add("simple210", new Simple210Rule(this));
            _rules.Add("simple310", new Simple310Rule(this));
            _rules.Add("simple320", new Simple320Rule(this));
            _rules.Add("simple321", new Simple321Rule(this));

            _rules.Add("simple310Goal", new Simple310GoalRule(this));
            _rules.Add("simple310Average", new Simple310AverageRule(this));


            _rules.Add("lyon", new LyonRule(this));
            _rules.Add("scooby", new ScoobyRule(this));
            _rules.Add("henderson", new HendersonRule(this));
            _rules.Add("hogly", new HoglyRule(this));
            _rules.Add("nordcup", new NordCupRule(this));
            _rules.Add("cholet", new CholetRule(this));

        }

        private IRule GetRule(Tourney tourney)
        {
            string ruleName = tourney.Rule ?? "simple";
            if (ruleName == "tournify")
            {
                return new TournifyRule(this, tourney);
            }
            return _rules.ContainsKey(ruleName) ? _rules[ruleName] : _rules["simple"];
        }

        public async Task<List<Tourney>> ListTourneys(int filterTeamId, CJoliContext context, CancellationToken ct)
        {
            return await GetCache("tourneys", $"{filterTeamId}", async () =>
            {
                IQueryable<Tourney> query = context.Tourneys;
                if (filterTeamId > 0)
                {
                    query = query
                    .Include(t => t.Teams).ThenInclude(t => t.Alias)
                    .Where(t => t.Teams.Any(t => t.Id == filterTeamId || (t.Alias != null && t.Alias.Id == filterTeamId)));
                }
                return (await query.OrderByDescending(t => t.StartTime).ToListAsync(ct)).Select(t =>
                {
                    t.Config = GetRule(t);
                    return t;
                }).ToList();
            }, ct);
        }

        public async Task<List<Team>> ListTeams(CJoliContext context, CancellationToken ct, bool onlyMainTeam = false)
        {
            return await GetCache("teams", $"{onlyMainTeam}", async () =>
            {
                if (onlyMainTeam)
                {
                    return await context.Team.Include(t => t.Alias).Where(t => t.Alias == null).OrderBy(t => t.Name).ToListAsync(ct);
                }
                else
                {
                    return await context.Team.OrderBy(t => t.Name).ToListAsync(ct);
                }
            }, ct);
        }

        public async Task<T> GetCache<T>(string key, string keyItem, Func<Task<T>> create, CancellationToken ct)
        {
            Stopwatch sw = Stopwatch.StartNew();

            ConcurrentDictionary<string, T> map = _memoryCache.GetOrCreate(key, entry => new ConcurrentDictionary<string, T>())!;

            var dto = await GetOrUpdateWithLock(keyItem, get: () =>
            {
                map.TryGetValue(keyItem, out var value);
                return value;
            }, update: async () =>
            {
                _logger.LogInformation($"Generate item");
                var dto = await create();
                map[keyItem] = dto;

                return dto;
            }, ct);
            _logger.LogInformation($"Time[{key}]:{sw.ElapsedMilliseconds}ms");
            return dto;
        }

        public async Task<RankingDto> GetTeamScore(int teamId, string[] seasons, string[] categories, CJoliContext context, CancellationToken ct)
        {
            return await GetCache("teamScores", $"team-{teamId}-{string.Join(",", seasons)}-{string.Join(",", categories)}",
                async () =>
                {
                    var team = context.Team.Single(t => t.Id == teamId);
                    var teamDto = team.ToDto();
                    var scores = await CalculateFullHistory(seasons, categories, context, ct);
                    var scoresDto = new ScoresDto()
                    {
                        ScoreAllTime = scores.Total,
                        ScoreTeamsAllTime = scores.Teams.ToDictionary(s => s.Key, s => s.Value.Score),
                    };
                    SortTeams(scoresDto.ScoreTeamsAllTime);
                    var cat = context.Tourneys
                        .Include(t => t.Teams)
                        .Where(t => t.Category != null && t.Teams.Contains(team))
                        .GroupBy(t => t.Category!)
                        .Select(kv => kv.Key).OrderBy(s => s).ToList();
                    var seas = context.Tourneys
                        .Include(t => t.Teams)
                        .Where(t => t.Season != null && t.Teams.Contains(team))
                        .GroupBy(t => t.Season!)
                        .Select(kv => kv.Key).OrderBy(s => s).ToList();

                    return new RankingDto()
                    {
                        Team = teamDto,
                        Scores = scoresDto,
                        Categories = cat,
                        Seasons = seas
                    };

                }, ct);
        }

        public class TeamScore
        {
            public required TeamDto Team { get; set; }
            public required ScoreFull Scores { get; set; }
        }

        private async Task<User> GetUserWithConfigMatch(string login, string tourneyUid, CJoliContext context, CancellationToken ct)
        {
            User? user = await context.Users
                .Include(u => u.Configs.Where(c => c.Tourney.Uid == tourneyUid)).ThenInclude(c => c.Tourney)
                .Include(u => u.Configs.Where(c => c.Tourney.Uid == tourneyUid)).ThenInclude(c => c.FavoriteTeam)
                .Include(u => u.UserMatches).SingleOrDefaultAsync(u => u.Login == login, ct);
            if (user == null)
            {
                throw new NotFoundException("User", login);
            }
            return user;
        }

        private async Task<User?> GetUserWithConfig(string? login, string tourneyUid, CJoliContext context, CancellationToken ct)
        {
            return await context.Users
                .Include(u => u.Configs.Where(c => c.Tourney.Uid == tourneyUid)).ThenInclude(c => c.Tourney)
                .Include(u => u.Configs.Where(c => c.Tourney.Uid == tourneyUid)).ThenInclude(c => c.FavoriteTeam)
                .SingleOrDefaultAsync(u => u.Login == login, ct);
        }

        private async Task<Tourney> GetTourney(string tourneyUid, User? user, CJoliContext context, CancellationToken ct)
        {
            bool isPlayer = user != null && !user.IsAdminWithNoCustomEstimate(tourneyUid);
            // without the simulation, a forecast must not change the ranking nor the teams of the finals
            bool isSimulation = user.HasCustomEstimate();
            Tourney? tourney = await context.Tourneys
                .Include(t => t.Phases).ThenInclude(p => p.Squads.OrderBy(s => s.Order)).ThenInclude(s => s.Positions.OrderBy(p => p.Value)).ThenInclude(p => p.Team)
                .Include(t => t.Phases).ThenInclude(p => p.Squads).ThenInclude(s => s.Positions).ThenInclude(p => p.ParentPosition)
                .Include(t => t.Phases).ThenInclude(p => p.Squads).ThenInclude(s => s.Matches).ThenInclude(m => m.UserMatches.Where(u => isPlayer && (isSimulation || u.Match.Done) && u.User == user))
                .Include(t => t.Phases).ThenInclude(p => p.Squads).ThenInclude(s => s.Matches).ThenInclude(
                    m => m.Estimates.Where(s => user != null && user.HasCustomEstimate() ? s.User == user : s.User == null)
                 )
                .Include(t => t.Phases).ThenInclude(p => p.Squads).ThenInclude(s => s.Matches).ThenInclude(m => m.MatchEvents.OrderBy(e => e.Minute).ThenBy(e => e.Id))
                .Include(t => t.Phases).ThenInclude(p => p.Squads).ThenInclude(s => s.Matches).ThenInclude(m => m.ScoreEntries.Where(e => !e.IsCancelled))
                .Include(t => t.Phases).ThenInclude(p => p.Events.OrderBy(e => e.Time)).ThenInclude(e => e.Positions)
                .Include(t => t.Teams).ThenInclude(t => t.TeamDatas.Where(d => d.Tourney.Uid == tourneyUid))
                .Include(t => t.Teams).ThenInclude(t => t.Alias)
                .Include(t => t.Teams).ThenInclude(t => t.MatchResults)
                //.Include(t => t.Messages.Where(m=>m.MessageType=="image").OrderByDescending(m=>m.Time))
                .FirstOrDefaultAsync(t => t.Uid == tourneyUid, ct);

            if (tourney == null)
            {
                throw new NotFoundException("Tourney", tourneyUid);
            }
            tourney.Ranks = (await context.Tourneys.Include(t => t.Ranks.OrderBy(r => r.Order)).FirstAsync(t => t.Uid == tourneyUid, ct)).Ranks;

            tourney.Config = GetRule(tourney);


            return tourney;
        }

        public async Task<Tourney> GetTourney(string tourneyUid, CJoliContext context, CancellationToken ct)
        {
            return await GetTourney(tourneyUid, null, context, ct);
        }


        private async Task<Ranking> GetRanking(string tourneyUid, User? user, bool? useEstimate, List<SimulatedScoreDto> tries, CJoliContext context, CancellationToken ct)
        {
            var tourney = await GetTourney(tourneyUid, user, context, ct);
            if (tourney.DisplayTime > DateTime.Now && !user.IsAdmin(tourneyUid))
            {
                tourney = new Tourney() { Uid = tourney.Uid, Name = tourney.Name };
            }
            var scores = await CalculateScores(tourney, user, estimate: useEstimate, ct);
            if (useEstimate == true)
            {
                scores = await Simulate(tourney, scores, user, tries, context, ct);
            }

            return new Ranking() { Tourney = tourney, Scores = scores };
        }

        // plays the tourney until the finals: each round needs the winners of the previous one
        private async Task<ScoresDto> Simulate(Tourney tourney, ScoresDto scores, User? user, List<SimulatedScoreDto> tries, CJoliContext context, CancellationToken ct)
        {
            var matches = tourney.Phases.SelectMany(p => p.Squads).SelectMany(s => s.Matches).Where(m => !m.Done).ToList();
            if (matches.Count == 0)
            {
                return scores;
            }
            User? forecaster = user.HasCustomEstimate() ? user : null;
            var estimates = await GetCache(GetEstimatesKey(tourney.Uid), $"{GetEstimatesKey(tourney.Uid)}-{forecaster?.Login}",
                () => _estimateService.EstimateAll(tourney, scores, forecaster, context, ct), ct);
            // invented scores: nothing below can be saved
            context.ChangeTracker.Clear();

            foreach (var match in matches)
            {
                var tried = tries.LastOrDefault(t => t.MatchId == match.Id);
                if (tried != null)
                {
                    match.UserMatches = [];
                    SetEstimate(match, (tried.ScoreA, tried.ScoreB));
                }
            }
            var triedIds = tries.Select(t => t.MatchId).ToHashSet();
            var toEstimate = matches.Where(m => !triedIds.Contains(m.Id) && (m.Estimates.Count == 0 || !IsFixed(m.PositionA) || !IsFixed(m.PositionB))).ToList();
            // at most one turn by round
            for (int i = 0; i < 10; i++)
            {
                scores = await CalculateScores(tourney, user, estimate: true, ct);
                var dto = new Ranking() { Tourney = tourney, Scores = scores }.ToDto();
                AffectationTeams(dto, true);
                var dtos = dto.Tourney!.Phases.SelectMany(p => p.Squads).SelectMany(s => s.Matches).ToDictionary(m => m.Id);
                bool hasChanged = false;
                foreach (var match in toEstimate)
                {
                    var teams = dtos[match.Id];
                    (int, int)? score = estimates.TryGetValue((teams.TeamIdA, teams.TeamIdB, match.Shot), out var value) ? value : null;
                    hasChanged |= SetEstimate(match, score);
                }
                if (!hasChanged)
                {
                    break;
                }
            }
            return scores;
        }

        private static string GetEstimatesKey(string uuid) => $"estimates-{uuid}";

        // the others depend on the ranking, or on the winner of a match
        private static bool IsFixed(Position position) => position.ParentPosition == null && position.MatchType == Models.MatchType.Normal;

        private static bool SetEstimate(Match match, (int ScoreA, int ScoreB)? score)
        {
            var old = match.Estimates.FirstOrDefault();
            if (old == null ? score == null : (old.ScoreA, old.ScoreB) == score)
            {
                return false;
            }
            match.Estimates = score == null ? [] : [new MatchEstimate() { Match = match, ScoreA = score.Value.ScoreA, ScoreB = score.Value.ScoreB }];
            return true;
        }

        public void ClearCache(string uuid, User? user, CJoliContext context)
        {
            _logger.LogInformation($"ClearCache for user:{user?.Login}");

            ClearCache(uuid, user, user.IsAdminWithNoCustomEstimate(uuid));
        }

        private void ClearCache(string uuid, User? user, bool isOfficial)
        {
            if (isOfficial)
            {
                _memoryCache.Remove(uuid);
                _memoryCache.Remove(GetEstimatesKey(uuid));
                _memoryCache.Remove("teamScores");
            }
            else if (user != null)
            {
                _memoryCache.Remove(GetEstimatesKey(uuid));
                var map = _memoryCache.GetOrCreate(uuid, entry => new ConcurrentDictionary<string, RankingDto>());
                map!.TryRemove($"{uuid}-{user.Login}-True", out _);
                map!.TryRemove($"{uuid}-{user.Login}-False", out _);
            }
        }


        public async Task<RankingDto> CreateRanking(string tourneyUid, string? login, bool? useEstimate, CJoliContext context, CancellationToken ct)
        {
            return await GetCache(tourneyUid, $"{tourneyUid}-{login ?? "anonymous"}-{useEstimate}",
                () => CalculateRanking(tourneyUid, login, useEstimate, [], context, ct), ct);
        }

        // the ranking if the matches to play end with these scores
        public Task<RankingDto> SimulateRanking(string tourneyUid, string? login, List<SimulatedScoreDto> tries, CJoliContext context, CancellationToken ct) =>
            tries.Count == 0 ? CreateRanking(tourneyUid, login, true, context, ct) : CalculateRanking(tourneyUid, login, true, tries, context, ct);

        private async Task<RankingDto> CalculateRanking(string tourneyUid, string? login, bool? useEstimate, List<SimulatedScoreDto> tries, CJoliContext context, CancellationToken ct)
        {
            User? user = await GetUserWithConfig(login, tourneyUid, context, ct);
            var ranking = await GetRanking(tourneyUid, user, useEstimate, tries, context, ct);
            var dto = ranking.ToDto();
            AffectationTeams(dto, useEstimate == true);
            await LoadRosters(dto, ranking.Tourney, context, ct);
            if (useEstimate != true)
            {
                UpdateMatchResult(dto, ranking.Tourney, context);
            }
            CalculateScoreTeams(dto, ranking.Tourney);
            CalculateHistoryByTimes(dto, ranking.Tourney, context);
            CalculateAllBetScores(dto, context);
            return dto;
        }


        private void UpdateMatchResult(RankingDto ranking, Tourney tourney, CJoliContext context)
        {
            try
            {
                var squads = ranking.Tourney!.Phases.SelectMany(p => p.Squads);
                var positions = squads.SelectMany(s => s.Positions);

                var matchDones = tourney.Phases.SelectMany(p => p.Squads).SelectMany(s => s.Matches).Where(m => m.Done);
                foreach (Match match in matchDones)
                {
                    var posA = match.PositionA;
                    var posB = match.PositionB;
                    var posADto = positions.Single(p => p.Id == posA.Id);
                    var posBDto = positions.Single(p => p.Id == posB.Id);
                    posA.Team = tourney.Teams.Single(t => t.Id == posADto.TeamId);
                    posB.Team = tourney.Teams.Single(t => t.Id == posBDto.TeamId);

                    if (match.MatchResults.Count > 2)
                    {
                        foreach (var r in match.MatchResults.Where(m => m.Team != posA.Team && m.Team != posB.Team))
                        {
                            context.Remove(r);
                        }
                    }

                    SaveMatchResult(posA, posB, match, match.ScoreA, match.ScoreB);
                    SaveMatchResult(posB, posA, match, match.ScoreB, match.ScoreA);

                }
                if (context.SaveChanges() > 0)
                {
                    // calculated with the old results
                    _memoryCache.Remove("teamScores");
                }
            }
            catch (Exception e)
            {
                _logger.LogError(e, "Unable to update MatchResult");
            }

        }

        private async Task<T> GetOrUpdateWithLock<T>(string key, Func<T?> get, Func<Task<T>> update, CancellationToken ct)
        {
            var data = get();
            if (data != null)
            {
                return data;
            }

            var cacheLock = locks.GetOrAdd(key, _ => new SemaphoreSlim(1, 1));
            if (!await cacheLock.WaitAsync(LockTimeout, ct))
            {
                // the calculation in progress may never end: leave its lock aside, or this key is blocked until a restart
                _logger.LogWarning("Lock timeout for {key}", key);
                locks.TryRemove(KeyValuePair.Create(key, cacheLock));
                return await update();
            }
            try
            {
                return get() ?? await update();
            }
            finally
            {
                cacheLock.Release();
            }
        }


        public async Task<GalleryDto> CreateGallery(string uuid, int page, string? login, bool waiting, bool hidden, bool random, CJoliContext context, CancellationToken ct)
        {
            User? user = await GetUserWithConfig(login, uuid, context, ct);
            bool isAdmin = user.IsAdmin(uuid);
            if (!isAdmin)
            {
                waiting = false;
                hidden = false;
            }

            var query = context.Messages.Where(m => m.Tourney.Uid == uuid && m.MessageType == "image").OrderByDescending(m => m.Time);
            int countWaiting = await query.CountAsync(m => !m.IsPublished && !m.IsHidden, ct);
            int countHidden = await query.CountAsync(m => m.IsHidden, ct);
            var photos = query.Where(m => m.IsPublished == !(waiting || hidden) && m.IsHidden == hidden);
            int count = await photos.CountAsync(ct);
            int pageSize = 12;
            List<Message> messages;
            if (random && count > pageSize)
            {
                Random rand = new Random();
                int skipper = rand.Next(0, count - pageSize);
                messages = await photos.Skip(skipper).Take(pageSize).ToListAsync(ct);
            }
            else
            {
                messages = await photos.Skip(pageSize * page).Take(pageSize).ToListAsync(ct);
            }
            var m = messages.ToDto();
            return new GalleryDto() { Page = page, PageSize = pageSize, Total = count, TotalWaiting = countWaiting, TotalHidden = countHidden, Messages = m };
        }

        private async Task UpdateEstimate(string uuid, string? login, bool isOfficial, CJoliContext context, CancellationToken ct)
        {
            User? user = await GetUserWithConfig(login, uuid, context, ct);
            User? originalUser = user;

            if (isOfficial)
            {
                user = null;
            }
            Tourney tourney = await GetTourney(uuid, user, context, ct);
            var scores = await CalculateScores(tourney, user, estimate: true, ct);
            try
            {
                await _estimateService.CalculateEstimates(tourney, scores, user, context, ct);
            }
            catch (Exception e)
            {
                _logger.LogError(e, "Unable to calculate Estimation");
            }
            ClearCache(uuid, originalUser, isOfficial);
            if (isOfficial)
            {
                _serverService.UpdateRanking(uuid);
            }
        }

        private async Task<ScoresDto> CalculateScores(Tourney tourney, User? user, bool? estimate, CancellationToken ct)
        {
            IRule rule = GetRule(tourney);

            var scoreTourney = new Score();
            var scoreSquads = new List<ScoreSquad>();
            var scorePhases = new Dictionary<int, List<Score>>();
            var phases = tourney.Phases;
            phases.Sort((a, b) => a.Id < b.Id ? -1 : 1);
            foreach (var phase in phases)
            {
                var scorePhase = new List<Score>();
                foreach (var squad in phase.Squads)
                {
                    var scoreSquad = await CalculateScoreSquad(squad, scoreTourney, scoreSquads, scorePhases, user, estimate, ct);
                    scoreSquads.Add(scoreSquad);
                    scorePhase.AddRange(scoreSquad.Scores.Select(s => s.Clone()));
                }
                scorePhase.Sort(rule.ScoreComparison(phase, null, rule));
                for (int i = 0; i < scorePhase.Count; i++)
                {
                    var score = scorePhase[i];
                    score.Rank = i + 1;
                    var scoreBefore = i > 0 ? scorePhase[i - 1] : null;
                    if (scoreBefore != null && score.Sources.ContainsKey(scoreBefore.PositionId) && score.Sources[scoreBefore.PositionId]?.Type == SourceType.equal)
                    {
                        score.Rank = scoreBefore.Rank;
                    }
                }

                scorePhases.Add(phase.Id, scorePhase);
            }

            return new ScoresDto { ScoreSquads = scoreSquads, ScoreTourney = scoreTourney, ScorePhases = scorePhases, Bet = new BetDto() };
        }

        public static void UpdateSource(Score a, Score b, SourceType type, double value, bool positive)
        {
            if (a.Sources.ContainsKey(b.PositionId))
            {
                a.Sources[b.PositionId] = new ScoreSource { Type = type, Value = value, Winner = (positive && value >= 0) || (!positive && value < 0) };
            }
            else
            {
                a.Sources.Add(b.PositionId, new ScoreSource { Type = type, Value = value, Winner = (positive && value >= 0) || (!positive && value < 0) });
            }
            if (b.Sources.ContainsKey(a.PositionId))
            {
                b.Sources[a.PositionId] = new ScoreSource { Type = type, Value = -value, Winner = (positive && -value >= 0) || (!positive && -value < 0) };
            }
            else
            {
                b.Sources.Add(a.PositionId, new ScoreSource { Type = type, Value = -value, Winner = (positive && -value >= 0) || (!positive && -value < 0) });
            }
        }

        private static int CompareItem(Score a, Score b, Func<Score, double> get, SourceType source, bool orderAsc, Func<double, double, double> getValue)
        {
            var valA = get(a);
            var valB = get(b);
            var diff = valA.CompareTo(valB);
            if (diff != 0)
            {
                if (orderAsc)
                {
                    UpdateSource(a, b, source, getValue(valA, valB), orderAsc);
                    return -diff;
                }
                else
                {
                    UpdateSource(a, b, source, getValue(valA, valB), !orderAsc);
                    return diff;
                }
            }
            return 0;
        }


        private Dictionary<string, Comparison<Score>> compares = new Dictionary<string, Comparison<Score>> {
            { "total", (a, b) => CompareItem(a,b,s=>s.Total,SourceType.total, true, (valA,valB)=>valA-valB) },
            { "goalDiff", (a, b) => CompareItem(a,b,s=>s.GoalDiff,SourceType.goalDiff, true, (valA,valB)=>valA-valB) },
            { "goalFor", (a, b) => CompareItem(a,b,s=>s.GoalFor,SourceType.goalFor, true, (valA,valB)=>valA-valB) },
            { "goalAgainst", (a, b) => CompareItem(a,b,s=>s.GoalAgainst,SourceType.goalAgainst, false, (valA,valB)=>valB-valA) },
            { "win", (a, b) => CompareItem(a,b,s=>s.Win,SourceType.win, true, (valA,valB)=>valA-valB) },
            { "loss", (a, b) => CompareItem(a,b,s=>s.Loss,SourceType.loss, false, (valA,valB)=>valB-valA) },
            { "shutOut", (a, b) => CompareItem(a,b,s=>s.ShutOut,SourceType.shutOut, true, (valA,valB)=>valA-valB) },
            { "avg", (a, b) => CompareItem(a,b,s=>s.Total/s.Game,SourceType.avg, true, (valA,valB)=>valA-valB) },
            { "penalty", (a, b) => CompareItem(a,b,s=>s.Penalty,SourceType.penalty, false, (valA,valB)=>valB-valA) },

        };



        private int CompareBreakers(List<Breaker> breakers, Score a, Score b)
        {
            foreach (var breaker in breakers)
            {
                var id = breaker.id!;
                var func = compares[id]!;
                var diff = func(a, b);
                if (diff != 0)
                {
                    return diff;
                }
            }
            return 0;
        }



        private Func<IList<Match>, Position, Position, IRule, Breaker, Comparison<Score>> CompareDirect =>
            (IList<Match> matches, Position positionA, Position positionB, IRule rule, Breaker breaker) => (Score a, Score b) =>
        {
            var matchesDirect = matches.OrderBy(m => m.Time)
                .Where(m => (m.PositionA == positionA && m.PositionB == positionB) || (m.PositionB == positionA && m.PositionA == positionB)).ToList();
            var scores = new Dictionary<int, Score>() { { positionA.Id, new Score() }, { positionB.Id, new Score() } };
            var m = matchesDirect.Aggregate(scores, (acc, m) =>
            {
                var userMatch = m.UserMatches.OrderByDescending(u => u.LogTime).FirstOrDefault(u => u.User != null);
                IMatch match = m.Done ? m : userMatch != null ? userMatch : m;

                var scoreA = scores[m.PositionA.Id];
                var scoreB = scores[m.PositionB.Id];
                UpdateScore(scoreA, scoreB, match, m, rule);
                return acc;
            });
            var scoreA = scores[positionA.Id];
            var scoreB = scores[positionB.Id];
            int result = CompareBreakers(breaker.children, scoreA, scoreB);
            if (result != 0)
            {
                UpdateSource(a, b, SourceType.direct, result, false);
                return result;
            }
            return 0;
        };

        private Func<Team?, Team?, Comparison<Score>> CompareYoungest => (Team? teamA, Team? teamB) => (Score a, Score b) =>
        {
            if (teamA != null && teamB != null)
            {
                int result = -teamA.Youngest?.CompareTo(teamB.Youngest) ?? 0;
                if (result != 0)
                {
                    UpdateSource(a, b, SourceType.youngest, result, false);
                    return result;
                }
            }
            return 0;
        };

        private List<Breaker> DefaultBreakers = new List<Breaker>() {
                new Breaker { id = "total" },
                new Breaker { id = "direct", children = new List<Breaker>{
                    new Breaker { id = "win" },
                    new Breaker { id = "loss" },
                }},
                new Breaker { id = "goalDiff" },
                new Breaker { id = "goalFor" },
                new Breaker { id = "goalAgainst" },
                new Breaker { id = "penalty" },
            };


        public Func<Phase, Squad?, IRule, Comparison<Score>> DefaultScoreComparison => CustomScoreComparison(DefaultBreakers);


        public Func<List<Breaker>, Func<Phase, Squad?, IRule, Comparison<Score>>> CustomScoreComparison
            => (List<Breaker> breakers)
            => (Phase phase, Squad? squad, IRule rule)
            => (Score a, Score b) =>
            {
                var positions = squad?.Positions ?? phase.Squads.SelectMany(s => s.Positions).ToList();
                var matches = squad?.Matches ?? phase.Squads.SelectMany(s => s.Matches).ToList();

                var positionA = positions.Single(p => p.Id == a.PositionId);
                var positionB = positions.Single(p => p.Id == b.PositionId);
                var teamA = positionA.Team;
                var teamB = positionB.Team;

                compares["direct"] = CompareDirect(matches, positionA, positionB, rule, breakers.Single(b => b.id == "direct"));
                compares["youngest"] = CompareYoungest(teamA, teamB);


                var diff = CompareBreakers(breakers, a, b);
                if (diff != 0)
                {
                    return diff;
                }
                UpdateSource(a, b, SourceType.equal, 0, true);
                return positionA.Value < positionB.Value ? -1 : 1;

            };

        public Action<Match, MatchDto> DefaultApplyForfeit = (Match match, MatchDto dto) =>
        {
            match.ForfeitA = dto.ForfeitA;
            match.ForfeitB = dto.ForfeitB;
            match.ScoreA = 0;
            match.ScoreB = 0;
        };


#pragma warning disable CS1998 // Async method lacks 'await' operators and will run synchronously
        private async Task<ScoreSquad> CalculateScoreSquad(Squad squad, Score scoreTourney, List<ScoreSquad> scoreSquads, Dictionary<int, List<Score>> scorePhases, User? user, bool? estimate, CancellationToken ct)
#pragma warning restore CS1998 // Async method lacks 'await' operators and will run synchronously
        {
            Dictionary<Models.MatchType, int> coefBracket = new Dictionary<Models.MatchType, int>() {
                { Models.MatchType.Final, 1 },
                { Models.MatchType.Semi, 2 },
                { Models.MatchType.Quarter, 4 },
                { Models.MatchType.Match8, 8 },
                { Models.MatchType.Match16, 16 },
                { Models.MatchType.Match32, 32 },
            };

            IRule rule = GetRule(squad.Phase.Tourney);
            Dictionary<int, Score> scores = rule.InitScoreSquad(squad, scoreSquads, scorePhases, user);
            if (squad.Type == SquadType.Bracket)
            {
                squad.Positions.Where(p => p.MatchType == Models.MatchType.Semi).ToDictionary(p => p.Id, p => new Score() { PositionId = p.Id, TeamId = p.Team?.Id ?? 0 });
            }
            squad.Matches.Aggregate(scores, (acc, m) =>
            {
                var userMatch = m.UserMatches.OrderByDescending(u => u.LogTime).FirstOrDefault(u => u.User == user);
                bool useCustom = user != null && user.HasCustomEstimate();

                if ((userMatch == null || !useCustom) && !m.Done)
                {
                    var estimateMatch = m.Estimates.FirstOrDefault();
                    if (estimateMatch != null && estimate.HasValue && estimate.Value)
                    {
                        userMatch = new UserMatch() { Match = m, ScoreA = estimateMatch.ScoreA, ScoreB = estimateMatch.ScoreB };
                    }
                    else
                    {
                        return acc;
                    }
                }
                IMatch match = m.Done ? m : userMatch!;
                var scoreA = acc[m.PositionA.Id];
                var scoreB = acc[m.PositionB.Id];
                UpdateScore(scoreA, scoreB, match, m, rule);
                // each match counts for its two teams, to compare a team with the average of all of them
                var matchA = new Score();
                var matchB = new Score();
                UpdateScore(matchA, matchB, match, m, rule);
                scoreTourney.Merge(matchA);
                scoreTourney.Merge(matchB);
                if (squad.Type == SquadType.Bracket)
                {
                    scoreA.Total = scoreA.Win > 0 ? coefBracket[m.MatchType] : 0;
                    scoreB.Total = scoreB.Win > 0 ? coefBracket[m.MatchType] : 0;
                }
                return acc;
            });
            var listScores = scores.Select(kv => kv.Value).OrderByDescending(x => x.Total).ToList();
            listScores = listScores.Select(s =>
            {
                Position? position = squad.Positions.Single(p => p.Id == s.PositionId);
                s.Total = Math.Round(s.Total - position.Penalty, 1);
                //s.Penalty = position.Penalty;
                return s;
            }).ToList();

            if (squad.Type == SquadType.Bracket)
            {
                var dico = listScores.Aggregate(new Dictionary<int, Score>(), (acc, score) =>
                {
                    if (!acc.ContainsKey(score.TeamId))
                    {
                        acc.Add(score.TeamId, new Score() { TeamId = score.TeamId });
                    }
                    acc[score.TeamId].Total += score.Total;
                    acc[score.TeamId].PositionId = score.PositionId;
                    return acc;
                });
                listScores = dico.Select(kv => kv.Value).ToList();
            }

            listScores.Sort(rule.ScoreComparison(squad.Phase, squad, rule));
            for (int i = 0; i < listScores.Count; i++)
            {
                var score = listScores[i];
                score.Rank = i + 1;
                var scoreBefore = i > 0 ? listScores[i - 1] : null;
                if (scoreBefore != null && score.Sources.ContainsKey(scoreBefore.PositionId) && score.Sources[scoreBefore.PositionId]?.Type == SourceType.equal)
                {
                    score.Rank = scoreBefore.Rank;
                }
            }


            var scoreSquad = new ScoreSquad() { SquadId = squad.Id, Scores = listScores };
            return scoreSquad;
        }

        private void CalculateBetScore(Match match, UserMatch userMatch)
        {
            int score = 0;
            ResetBetScore(userMatch); // the score of the match can be corrected
            if (userMatch.LogTime > match.Time && userMatch.User != null)
            {
                return;
            }
            // Tournify keeps the draw before the shootout, while a forecast gives one more goal to the winner
            bool isDraw = match.ScoreA == match.ScoreB;
            int scoreA = match.ScoreA + (isDraw && match.WinnerA ? 1 : 0);
            int scoreB = match.ScoreB + (isDraw && match.WinnerB ? 1 : 0);
            if (scoreA == userMatch.ScoreA && scoreB == userMatch.ScoreB)
            {
                userMatch.BetScore = 10;
                userMatch.BetPerfect = true;
                return;
            }
            int diffMatch = scoreA - scoreB;
            int diffUserMatch = userMatch.ScoreA - userMatch.ScoreB;
            if (diffMatch * diffUserMatch > 0 || diffMatch == diffUserMatch)
            {
                userMatch.BetWinner = true;
                score += 5;
            }
            if (diffMatch == diffUserMatch && diffMatch != 0)
            {
                userMatch.BetDiff = true;
                score += 2;
            }
            if (scoreA == userMatch.ScoreA)
            {
                userMatch.BetGoal = true;
                score += 1;
            }
            if (scoreB == userMatch.ScoreB)
            {
                userMatch.BetGoal = true;
                score += 1;
            }
            userMatch.BetScore = score;
        }

        private static void ResetBetScore(UserMatch userMatch)
        {
            userMatch.BetScore = 0;
            userMatch.BetPerfect = false;
            userMatch.BetWinner = false;
            userMatch.BetDiff = false;
            userMatch.BetGoal = false;
        }

        // the robot plays its estimate, then everybody gets the points
        private void CalculateBetScores(Match match)
        {
            var estimate = match.Estimates.FirstOrDefault(e => e.User == null);
            if (estimate != null)
            {
                var dtoBot = new MatchDto { Id = match.Id, ScoreA = estimate.ScoreA, ScoreB = estimate.ScoreB };
                UpsertUserMatch(dtoBot, match, null);
            }
            foreach (var userMatch in match.UserMatches)
            {
                CalculateBetScore(match, userMatch);
            }
        }

        // after Tournify: the points of the matches with a new score, then the estimates of the next matches
        public void UpdateBets(string uuid, List<int> matchIds, CJoliContext context) =>
            RunThread(async (CJoliContext context) =>
            {
                var matches = await context.Match
                    .Include(m => m.PositionA)
                    .Include(m => m.PositionB)
                    .Include(m => m.Winner)
                    .Include(m => m.UserMatches).ThenInclude(u => u.User)
                    .Include(m => m.Estimates.Where(e => e.User == null))
                    .Where(m => matchIds.Contains(m.Id) && m.Done).ToListAsync();
                matches.ForEach(CalculateBetScores);
                await context.SaveChangesAsync();
                await UpdateEstimate(uuid, null, true, context, CancellationToken.None);
            }, context);


        private void AffectationTeams(RankingDto ranking, bool useEstimate)
        {
            var squads = ranking.Tourney!.Phases.SelectMany(p => p.Squads);
            var positions = squads.SelectMany(s => s.Positions);
            var matches = squads.SelectMany(s => s.Matches);

            foreach (var position in positions.Where(p => p.ParentPosition != null))
            {
                List<Score> scores;
                if (position.ParentPosition!.SquadId > 0)
                {
                    var scoreSquad = ranking.Scores!.ScoreSquads.Find(s => s.SquadId == position.ParentPosition!.SquadId);
                    scores = scoreSquad?.Scores ?? new List<Score>();
                }
                else
                {
                    scores = ranking.Scores!.ScorePhases[position.ParentPosition!.PhaseId];
                }
                var score = scores[(position.ParentPosition?.Value ?? 1) - 1];
                if (score != null && score.Game > 0)
                {
                    var positionParent = positions.Single(p => p.Id == score.PositionId);
                    position.TeamId = positionParent.TeamId;
                }
                else
                {
                    position.TeamId = 0;
                }
            }
            // the quarters before the semis
            foreach (var position in positions.Where(p => p.MatchType != 0).OrderByDescending(p => p.MatchType))
            {
                var m = matches.SingleOrDefault(m => m.SquadId == position.SquadId && m.MatchType == position.MatchType && m.MatchOrder == position.MatchOrder);
                var userMatch = m?.UserMatch;
                IMatch? match = m != null && m.Done ? m : userMatch;
                if (match == null && useEstimate && m?.Estimate != null)
                {
                    match = new UserMatchDto() { ScoreA = m.Estimate.ScoreA, ScoreB = m.Estimate.ScoreB };
                }
                if (match != null)
                {
                    var positionId = 0;
                    if (position.Winner)
                    {
                        positionId = match.ScoreA > match.ScoreB || match.ForfeitB || match.WinnerA ? m!.PositionIdA : m!.PositionIdB;
                    }
                    else
                    {
                        positionId = match.ScoreA > match.ScoreB || match.ForfeitB || match.WinnerA ? m!.PositionIdB : m!.PositionIdA;
                    }
                    var positionParent = positions.Single(p => p.Id == positionId);
                    position.TeamId = positionParent.TeamId;
                }
            }
            foreach (var match in matches)
            {
                match.TeamIdA = positions.Single(p => p.Id == match.PositionIdA).TeamId;
                match.TeamIdB = positions.Single(p => p.Id == match.PositionIdB).TeamId;
            }
            //Assign rank
            foreach (var rank in ranking.Tourney.Ranks)
            {
                var squad = squads.Single(s => s.Id == rank.SquadId);
                if (squad.Type == SquadType.Bracket)
                {
                    //TODO
                }
                else
                {
                    var scoreSquad = ranking.Scores!.ScoreSquads.SingleOrDefault(s => s.SquadId == rank.SquadId);
                    if (scoreSquad != null)
                    {
                        var score = scoreSquad.Scores[rank.Value - 1];
                        rank.TeamId = positions.Single(p => p.Id == score.PositionId).TeamId;
                    }
                }
            }
        }

        private void CalculateScoreTeams(RankingDto ranking, Tourney tourney)
        {

            var mapTeams = ranking.Tourney!.Teams.ToDictionary(t => t.Id, t => new List<Score>());

            var teams = ranking.Tourney.Teams;
            var positions = ranking.Tourney.Phases.SelectMany(p => p.Squads).SelectMany(s => s.Positions);
            var matches = ranking.Tourney.Phases.SelectMany(p => p.Squads).SelectMany(s => s.Matches).Where(m => m.Done || m.UserMatch != null).OrderBy(m => m.Time);
            matches.Aggregate(mapTeams, (acc, m) =>
            {
                var positionA = positions.SingleOrDefault(p => p.Id == m.PositionIdA);
                var positionB = positions.SingleOrDefault(p => p.Id == m.PositionIdB);
                if (positionA == null || positionB == null)
                {
                    return acc;
                }
                var teamA = teams.SingleOrDefault(t => t.Id == positionA.TeamId);
                var teamB = teams.SingleOrDefault(t => t.Id == positionB.TeamId);
                if (teamA == null || teamB == null)
                {
                    return acc;
                }

                var listA = acc[teamA.Id];
                var listB = acc[teamB.Id];
                var scoreA = new Score() { TeamId = teamA.Id };
                var scoreB = new Score() { TeamId = teamB.Id };

                IMatch match = m.Done ? m : m.UserMatch != null ? m.UserMatch : m;

                IRule rule = GetRule(tourney);
                UpdateScore(scoreA, scoreB, match, m, rule);

                if (listA.Count > 0)
                {
                    scoreA.Merge(listA.Last());
                }
                if (listB.Count > 0)
                {
                    scoreB.Merge(listB.Last());
                }
                listA.Add(scoreA);
                listB.Add(scoreB);
                return acc;
            });
            var scoreTeams = mapTeams.ToDictionary(kv => kv.Key, kv => kv.Value.LastOrDefault() ?? new Score() { TeamId = kv.Key });
            SortTeams(scoreTeams);
            ranking.Scores!.ScoreTeams = scoreTeams;
        }

        private async Task<ScoreFull> CalculateFullHistory(string[] seasons, string[] categories, CJoliContext context, CancellationToken ct)
        {
            IQueryable<MatchResult> query = context.MatchResult;//.Where(r => r.Win == 1 || r.Neutral == 1);
            if (seasons.Length > 0)
            {
                query = query.Where(r => seasons.Contains(r.Match.Squad!.Phase.Tourney.Season));
            }
            if (categories.Length > 0)
            {
                query = query.Where(r => categories.Contains(r.Match.Squad!.Phase.Tourney.Category));
            }

            Score scoreTotal = GetTotal(query);

            var selectMapTourney = async (IQueryable<IMatchResult> query) =>
            {
                var listScore = await query
                    .GroupBy(r => new SeasonCategoryTourney()
                    {
                        Season = r.Match.Squad!.Phase.Tourney.Season!,
                        Category = r.Match.Squad.Phase.Tourney.Category!,
                        Tourney = r.Match.Squad.Phase.Tourney.Uid,
                    })
                .ToDictionaryAsync(kv => kv.Key, kv => ISelectScoreSeasonCategoryTourney(kv), ct) ?? new Dictionary<SeasonCategoryTourney, Score>();
                return listScore;
            };
            var allScores = (await selectMapTourney(query.Where(r => r.Win == 1 || r.Neutral == 1))).Select(kv => kv.Value).ToList();

            var funcMapSeasonCategoryTeam = async (IQueryable<MatchResult> query) =>
            {
                var mapScore = await query
                    .GroupBy(r => new SeasonCategoryTeam()
                    {
                        Season = r.Match.Squad!.Phase.Tourney.Season!,
                        Category = r.Match.Squad.Phase.Tourney.Category!,
                        Tourney = r.Match.Squad.Phase.Tourney.Uid,
                        TeamId = r.Team.Id
                    })
                    .ToDictionaryAsync(kv => kv.Key, kv => ISelectScoreSeasonCategoryTeam(kv), ct) ?? new Dictionary<SeasonCategoryTeam, Score>();
                return mapScore;
            };
            var scores = await funcMapSeasonCategoryTeam(query);


            var mapTeams = scores.Aggregate(new Dictionary<int, ScoreTeam>(), (acc, kv) =>
            {
                if (!acc.ContainsKey(kv.Key.TeamId))
                {
                    acc.Add(kv.Key.TeamId, new ScoreTeam()
                    {
                        Score = new Score() { TeamId = kv.Key.TeamId },
                        AllScores = new List<Score>()
                    });
                }
                var score = acc[kv.Key.TeamId];
                var s = kv.Value;

                score.Score.Merge(s);
                score.AllScores.Add(s);

                return acc;
            });
            return new ScoreFull() { Total = scoreTotal, AllScores = allScores, Teams = mapTeams };
        }

        public class ScoreFull
        {
            public required Score Total { get; set; }
            public required List<Score> AllScores { get; set; }
            public required Dictionary<int, ScoreTeam> Teams { get; set; }
        }

        public class ScoreTeam
        {
            public required Score Score { get; set; }
            public required List<Score> AllScores { get; set; }
        }

        class SeasonCategoryTourney
        {
            public required string Season { get; set; }
            public required string Category { get; set; }
            public required string Tourney { get; set; }
        }


        class SeasonCategoryTeam
        {
            public required string Season { get; set; }
            public required string Category { get; set; }
            public required string Tourney { get; set; }
            public required int TeamId { get; set; }
        }

        private void CalculateHistoryByTimes(RankingDto ranking, Tourney tourney, CJoliContext context)
        {
            var query = context.MatchResult.Where(r => r.Match.Squad!.Phase.Tourney.Category == tourney.Category);

            ranking.Scores!.ScoreAllTime = GetTotal(query);
            ranking.Scores.ScoreSeason = GetTotal(query.Where(r => r.Match.Squad!.Phase.Tourney.Season == tourney.Season));

            var teamIds = tourney.Teams.Select(t => t.Id);
            var queryMatch = context.MatchResult.Where(r => r.Match.Squad!.Phase.Tourney.Category == tourney.Category && teamIds.Contains(r.Team.Id));
            var queryMatchSeason = queryMatch.Where(r => r.Match.Squad!.Phase.Tourney.Season == tourney.Season);

            var funcMap = (IQueryable<MatchResult> query) =>
            {
                var mapScore = query
                    .GroupBy(r => r.Team.Id)
                    .ToDictionary(kv => kv.Key, kv => ISelectScore(kv)) ?? new Dictionary<int, Score>();
                return mapScore;
            };
            var mapAllTeam = funcMap(queryMatch);
            var mapAllTeamSeason = funcMap(queryMatchSeason);

            tourney.Teams.ToList().ForEach(t =>
            {
                if (!mapAllTeam.ContainsKey(t.Id))
                {
                    mapAllTeam.Add(t.Id, new Score() { TeamId = t.Id });
                }
                if (!mapAllTeamSeason.ContainsKey(t.Id))
                {
                    mapAllTeamSeason.Add(t.Id, new Score() { TeamId = t.Id });
                }

            });

            SortTeams(mapAllTeam);
            SortTeams(mapAllTeamSeason);


            ranking.Scores.ScoreTeamsAllTime = mapAllTeam;
            ranking.Scores.ScoreTeamsSeason = mapAllTeamSeason;

        }

        // each match has one result for each of its two teams
        private static Score GetTotal(IQueryable<MatchResult> query)
        {
            return query.GroupBy(r => 1).Select(o => new Score
            {
                Game = o.Count(),
                Win = o.Sum(m => m.Win),
                Neutral = o.Sum(m => m.Neutral),
                Loss = o.Sum(m => m.Loss),
                GoalFor = o.Sum(m => m.GoalFor),
                GoalAgainst = o.Sum(m => m.GoalAgainst),
                GoalDiff = o.Sum(m => m.GoalDiff),
                ShutOut = o.Sum(m => m.ShutOut)
            }).SingleOrDefault() ?? new Score();
        }

        private Score ISelectScoreSeasonCategoryTeam(IGrouping<SeasonCategoryTeam, IMatchResult> o)
        {
            return new Score
            {
                TeamId = o.Key.TeamId,
                Season = o.Key.Season,
                Category = o.Key.Category,
                Tourney = o.Key.Tourney,
                Game = o.Count(),
                Win = o.Sum(m => m.Win),
                Neutral = o.Sum(m => m.Neutral),
                Loss = o.Sum(m => m.Loss),
                GoalFor = o.Sum(m => m.GoalFor),
                GoalAgainst = o.Sum(m => m.GoalAgainst),
                GoalDiff = o.Sum(m => m.GoalDiff),
                ShutOut = o.Sum(m => m.ShutOut)
            };
        }

        private Score ISelectScoreSeasonCategoryTourney(IGrouping<SeasonCategoryTourney, IMatchResult> o)
        {
            return new Score
            {
                TeamId = 0,
                Season = o.Key.Season,
                Category = o.Key.Category,
                Tourney = o.Key.Tourney,
                Game = o.Count(),
                Win = o.Sum(m => m.Win),
                Neutral = o.Sum(m => m.Neutral),
                Loss = o.Sum(m => m.Loss),
                GoalFor = o.Sum(m => m.GoalFor),
                GoalAgainst = o.Sum(m => m.GoalAgainst),
                GoalDiff = o.Sum(m => m.GoalDiff),
                ShutOut = o.Sum(m => m.ShutOut)
            };
        }


        private Score ISelectScore(IGrouping<int, IMatchResult> o)
        {
            return new Score
            {
                TeamId = o.Key,
                Game = o.Count(),
                Win = o.Sum(m => m.Win),
                Neutral = o.Sum(m => m.Neutral),
                Loss = o.Sum(m => m.Loss),
                GoalFor = o.Sum(m => m.GoalFor),
                GoalAgainst = o.Sum(m => m.GoalAgainst),
                GoalDiff = o.Sum(m => m.GoalDiff),
                ShutOut = o.Sum(m => m.ShutOut)
            };
        }



        private void CalculateAllBetScores(RankingDto ranking, CJoliContext context)
        {
            var source = _configuration["Source"];
            int tourneyId = ranking.Tourney!.Id;
            var query = context.UserMatch
                .Where(u => u.Match.Squad!.Phase.Tourney.Id == tourneyId && u.Match.Done && (u.User!.Source == source || u.User == null))
                .Include(u => u.User).ThenInclude(u => u != null ? u.Configs : null);
            var scores = query
                .GroupBy(u => u.User).Select(kv =>
                    new BetScoreDto
                    {
                        UserId = kv.Key != null ? kv.Key.Id : 0,
                        Score = kv.Sum(u => u.BetScore),
                        Perfect = kv.Count(u => u.BetPerfect),
                        Winner = kv.Count(u => u.BetWinner),
                        Diff = kv.Count(u => u.BetDiff),
                        Goal = kv.Count(u => u.BetGoal)
                    }).OrderByDescending(s => s.Score).ThenByDescending(s => s.Perfect).ToList();
            ranking.Scores!.Bet!.Scores = scores;
            var allUsers = scores.Select(s => s.UserId);
            ranking.Scores.Bet.Users = context.Users.Include(c => c.Configs.Where(c => c.Tourney.Id == tourneyId)).Where(u => allUsers.Contains(u.Id)).ToList().ToDto();
            ranking.Scores.Bet.Teams = CalculateBetTeams(ranking.Scores.Bet);
        }

        // only the 3 best players count: a team with many players has no advantage
        private static List<BetTeamDto> CalculateBetTeams(BetDto bet)
        {
            var scores = bet.Scores.ToDictionary(s => s.UserId, s => s.Score);
            return bet.Users
                .GroupBy(u => u.Configs?.FirstOrDefault()?.FavoriteTeamId ?? 0, u => scores[u.Id])
                .Where(g => g.Key > 0)
                .Select(g => new BetTeamDto()
                {
                    TeamId = g.Key,
                    Score = Math.Round(g.OrderDescending().Take(3).Average(), 1),
                    Players = g.Count()
                })
                .OrderByDescending(t => t.Score).ToList();
        }

        public class ColumnDef
        {
            public required string Type;
            public required Func<Score, int> Val;
            public bool Reverse;
        }

        private void SortTeams(Dictionary<int, Score> scoreTeams)
        {
            // no rank before the first match of a team
            var listScores = scoreTeams.Values.Where(s => s.Game > 0).ToList();
            var columns = new List<ColumnDef>{
            new ColumnDef{
                Type="win",
                Val=(Score s)=>s.Win,
                Reverse=false,
            },
            new ColumnDef{
                Type="neutral",
                Val=(Score s)=>s.Neutral,
                Reverse=false,
            },
            new ColumnDef{
                Type="loss",
                Val=(Score s)=>s.Loss,
                Reverse=true,
            },
            new ColumnDef{
                Type="goalFor",
                Val=(Score s)=>s.GoalFor,
                Reverse=false,
            },
            new ColumnDef{
                Type="goalAgainst",
                Val=(Score s)=>s.GoalAgainst,
                Reverse=true,
            },
            new ColumnDef{
                Type="shutOut",
                Val=(Score s)=>s.ShutOut,
                Reverse=false,
            },
            new ColumnDef{
                Type="goalDiff",
                Val=(Score s)=>s.GoalDiff,
                Reverse=false,
            },
            new ColumnDef{
                Type="penalty",
                Val=(Score s)=>s.Penalty,
                Reverse=true,
            },
            };
            listScores.ForEach(score =>
            {
                int teamId = score.TeamId;
                var mapResult = columns.Aggregate(new Dictionary<string, RankInfo>(), (acc, c) =>
                {
                    var tmp = new List<Score>(listScores);
                    tmp.Sort((a, b) =>
                    {
                        var valueA = (double)c.Val(a) / a.Game;
                        var valueB = (double)c.Val(b) / b.Game;
                        if (valueA > valueB) return c.Reverse ? 1 : -1;
                        else if (valueA < valueB) return c.Reverse ? -1 : 1;
                        else if (a.TeamId == teamId) return -1;
                        else if (b.TeamId == teamId) return 1;
                        return 1;
                    });
                    int rank = tmp.FindIndex(s => s.TeamId == teamId);

                    var filterTmp = tmp.Where(s => s.Game > 0).ToList();
                    if (filterTmp.Count > 0)
                    {
                        int max = c.Reverse ? c.Val(filterTmp[filterTmp.Count - 1]) : c.Val(filterTmp[0]);
                        double maxRatio = 0;
                        if ((c.Reverse && filterTmp[filterTmp.Count - 1].Game > 0) || (!c.Reverse && filterTmp[0].Game > 0))
                        {
                            maxRatio = c.Reverse ? (double)c.Val(filterTmp[filterTmp.Count - 1]) / filterTmp[filterTmp.Count - 1].Game : (double)c.Val(filterTmp[0]) / filterTmp[0].Game;
                        }
                        int min = c.Reverse ? c.Val(filterTmp[0]) : c.Val(filterTmp[filterTmp.Count - 1]);
                        double minRatio = 0;
                        if ((c.Reverse && filterTmp[0].Game > 0) || (!c.Reverse && filterTmp[filterTmp.Count - 1].Game > 0))
                        {
                            minRatio = c.Reverse ? (double)c.Val(filterTmp[0]) / filterTmp[0].Game : (double)c.Val(filterTmp[filterTmp.Count - 1]) / filterTmp[filterTmp.Count - 1].Game;
                        }
                        acc[c.Type] = new RankInfo { Rank = rank, Min = min, Max = max, MinRatio = minRatio, MaxRatio = maxRatio };
                    }
                    else
                    {
                        acc[c.Type] = new RankInfo { Rank = rank, Min = 0, Max = 0, MinRatio = 0, MaxRatio = 0 };
                    }

                    return acc;
                });
                scoreTeams[teamId].Ranks = mapResult;
            });
        }

        public enum ScoreType
        {
            Win,
            Loss,
            Neutral,
            Forfeit
        }

        public double Total(ScoreType type, IRule rule, double total, int score)
        {
            switch (type)
            {
                case ScoreType.Win:
                    return total + rule.Win;
                case ScoreType.Loss:
                    return total + rule.Loss;
                case ScoreType.Neutral:
                    return total + rule.Neutral;
                case ScoreType.Forfeit:
                    return total + rule.Forfeit;
            }
            return total;
        }

        public void UpdateScore(Score scoreA, Score scoreB, IMatch match, IPenalty penalty, IRule rule)
        {
            scoreA.Time = match.Time;
            scoreB.Time = match.Time;

            scoreA.Game++;
            scoreB.Game++;
            scoreA.Penalty += penalty.PenaltyA;
            scoreB.Penalty += penalty.PenaltyB;

            bool isForfeit = match.ForfeitA || match.ForfeitB;
            if (match.ScoreA > match.ScoreB || match.ForfeitB || match.WinnerA)
            {
                scoreA.Win++;
                scoreB.Loss++;

                scoreA.Total = rule.Total(ScoreType.Win, scoreA.Total, match.ScoreA);
                scoreB.Total = rule.Total(match.ForfeitB ? ScoreType.Forfeit : ScoreType.Loss, scoreB.Total, match.ScoreB);
            }
            else if (match.ScoreA < match.ScoreB || match.ForfeitA || match.WinnerB)
            {
                scoreA.Loss++;
                scoreB.Win++;

                scoreA.Total = rule.Total(match.ForfeitA ? ScoreType.Forfeit : ScoreType.Loss, scoreA.Total, match.ScoreA);
                scoreB.Total = rule.Total(ScoreType.Win, scoreB.Total, match.ScoreB);
            }
            else
            {
                scoreA.Neutral++;
                scoreB.Neutral++;

                scoreA.Total = rule.Total(ScoreType.Neutral, scoreA.Total, match.ScoreA);
                scoreB.Total = rule.Total(ScoreType.Neutral, scoreB.Total, match.ScoreB);
            }
            scoreA.GoalFor += match.ScoreA;
            scoreA.GoalAgainst += match.ScoreB;
            scoreA.GoalDiff += match.ScoreA - match.ScoreB;
            scoreA.ShutOut += !isForfeit && match.ScoreB == 0 ? 1 : 0;

            scoreB.GoalFor += match.ScoreB;
            scoreB.GoalAgainst += match.ScoreA;
            scoreB.GoalDiff += match.ScoreB - match.ScoreA;
            scoreB.ShutOut += !isForfeit && match.ScoreA == 0 ? 1 : 0;

        }


        // the real score, not a forecast. An admin keeps the own mode, even with a link
        private static bool IsOfficial(User? user, string uuid, ScoreEntrySource? source)
        {
            return user.IsAdminWithNoCustomEstimate(uuid) || (source != null && !user.IsAdmin(uuid));
        }

        public async Task SaveMatch(MatchDto dto, string? login, string uuid, CJoliContext context, CancellationToken ct, ScoreEntrySource? source = null)
        {
            var serverSource = _configuration["Source"];

            User? user = login == null ? null : await GetUserWithConfigMatch(login, uuid, context, ct);
            Match? match = await context.Match
                .Include(m => m.PositionA).ThenInclude(p => p.Team).ThenInclude(t => t != null ? t.MatchResults : null)
                .Include(m => m.PositionB).ThenInclude(p => p.Team).ThenInclude(t => t != null ? t.MatchResults : null)
                .Include(m => m.Winner)
                .Include(m => m.UserMatches.Where(u => u.User == null || u.User.Source == serverSource)).ThenInclude(u => u.User)
                .Include(m => m.Squad).ThenInclude(s => s!.Phase).ThenInclude(p => p.Tourney)
                .Include(m => m.Estimates.Where(e => e.User == null))
                .SingleOrDefaultAsync(m => m.Id == dto.Id && m.Squad!.Phase.Tourney.Uid == uuid, ct);
            if (match == null)
            {
                throw new NotFoundException("Match", dto.Id);
            }
            bool isOfficial = IsOfficial(user, uuid, source);
            bool isEnd = isOfficial && !match.Done;
            IRule rule = GetRule(match.Squad!.Phase.Tourney);
            if (isOfficial)
            {
                match.Done = true;
                if (dto.ForfeitA || dto.ForfeitB)
                {
                    rule.ApplyForfeit(match, dto);
                }
                else
                {
                    match.ScoreA = dto.ScoreA;
                    match.ScoreB = dto.ScoreB;
                }
                match.ScoreEntries.Add(new ScoreEntry()
                {
                    Match = match,
                    Source = source ?? ScoreEntrySource.Admin,
                    Login = login,
                    ScoreA = match.ScoreA,
                    ScoreB = match.ScoreB,
                    ForfeitA = match.ForfeitA,
                    ForfeitB = match.ForfeitB,
                    Time = DateExtension.FrenchNow
                });
                SaveMatchResult(match.PositionA, match.PositionB, match, match.ScoreA, match.ScoreB);
                SaveMatchResult(match.PositionB, match.PositionA, match, match.ScoreB, match.ScoreA);

                CalculateBetScores(match);

                await NotifyWebhook(match);

            }
            else if (user != null)
            {
                CheckNotStarted(match);
                UpsertUserMatch(dto, match, user);
            }
            await context.SaveChangesAsync(ct);
            ClearCache(uuid, user, isOfficial);
            if (isEnd)
            {
                NotifyMatch(match.Id, context);
            }
            RunThread(async (CJoliContext context) => await UpdateEstimate(uuid, login, isOfficial, context, new CancellationToken()), context);
        }

        private static void CheckNotStarted(Match match)
        {
            if (HasStarted(match))
            {
                throw new AlreadyException($"Match {match.Id} has started");
            }
        }

        private static bool HasStarted(Match match) => match.Done || match.Time <= DateExtension.FrenchNow;

        // of everybody, without the robot. Nobody can copy them: empty while a forecast is possible
        public async Task<List<MatchForecastDto>> ListMatchForecasts(string uuid, int matchId, CJoliContext context, CancellationToken ct)
        {
            Match? match = await context.Match.SingleOrDefaultAsync(m => m.Id == matchId && m.Squad!.Phase.Tourney.Uid == uuid, ct);
            if (match == null)
            {
                throw new NotFoundException("Match", matchId);
            }
            if (!HasStarted(match))
            {
                return [];
            }
            var source = _configuration["Source"];
            return await context.UserMatch
                .Where(u => u.Match == match && u.User!.Source == source)
                .OrderByDescending(u => u.BetScore).ThenBy(u => u.User!.Login)
                .Select(u => new MatchForecastDto() { UserId = u.User!.Id, Login = u.User.Login, ScoreA = u.ScoreA, ScoreB = u.ScoreB, BetScore = u.BetScore })
                .ToListAsync(ct);
        }

        public async Task<List<ForecastDto>> ListForecasts(string uuid, string login, CJoliContext context, CancellationToken ct)
        {
            return await context.UserMatch
                .Where(u => u.User!.Login == login && u.Match.Squad!.Phase.Tourney.Uid == uuid)
                .OrderBy(u => u.LogTime)
                .Select(u => new ForecastDto() { MatchId = u.Match.Id, ScoreA = u.ScoreA, ScoreB = u.ScoreB })
                .ToListAsync(ct);
        }

        // always a forecast: SaveMatch gives the real score when an admin uses it
        public async Task SaveForecast(string uuid, string login, ForecastDto dto, CJoliContext context, CancellationToken ct)
        {
            User user = _userService.GetUser(login, context);
            Match? match = await context.Match
                .Include(m => m.UserMatches.Where(u => u.User == user))
                .SingleOrDefaultAsync(m => m.Id == dto.MatchId && m.Squad!.Phase.Tourney.Uid == uuid, ct);
            if (match == null)
            {
                throw new NotFoundException("Match", dto.MatchId);
            }
            CheckNotStarted(match);
            UpsertUserMatch(new MatchDto() { Id = match.Id, ScoreA = dto.ScoreA, ScoreB = dto.ScoreB }, match, user);
            await context.SaveChangesAsync(ct);
            ClearCache(uuid, user, false);
        }

        public async Task RemoveForecast(string uuid, string login, int matchId, CJoliContext context, CancellationToken ct)
        {
            User user = _userService.GetUser(login, context);
            Match? match = await context.Match
                .Include(m => m.UserMatches.Where(u => u.User == user))
                .SingleOrDefaultAsync(m => m.Id == matchId && m.Squad!.Phase.Tourney.Uid == uuid, ct);
            if (match == null)
            {
                throw new NotFoundException("Match", matchId);
            }
            CheckNotStarted(match);
            context.RemoveRange(match.UserMatches.Where(u => u.User == user));
            await context.SaveChangesAsync(ct);
            ClearCache(uuid, user, false);
        }

        // a result entered another day, to prepare or complete the tourney, is not news. PushAnyDay: to try before a tourney
        private bool IsNews(DateTime time) => time.Date == DateExtension.FrenchNow.Date || _configuration["PushAnyDay"] == "true";

        // same names as the site: Cholet tourneys rename the team, the others add a suffix
        private static async Task<Dictionary<int, string>> GetTeamNames(string uid, int[] teamIds, CJoliContext context)
        {
            var teams = await context.Team.Where(t => teamIds.Contains(t.Id)).Select(t => new
            {
                t.Id,
                t.Name,
                Suffix = t.TeamDatas.Where(d => d.Tourney.Uid == uid).Select(d => d.Name).FirstOrDefault(),
            }).ToListAsync();
            return teams.ToDictionary(t => t.Id, t => string.IsNullOrEmpty(t.Suffix) ? t.Name : uid.StartsWith("cholet") ? t.Suffix : $"{t.Name} {t.Suffix}");
        }

        private record KnownMatch(int Id, int TeamIdA, int TeamIdB, string NameA, string NameB)
        {
            public int[] TeamIds => [TeamIdA, TeamIdB];
        }

        // without the matches whose teams are not known yet
        private async Task<List<KnownMatch>> GetKnownMatches(string uid, int[] matchIds, CJoliContext context)
        {
            // after the first phase, only the ranking knows the teams of a match
            var ranking = await CreateRanking(uid, null, false, context, CancellationToken.None);
            var matches = ranking.Tourney!.Phases.SelectMany(p => p.Squads).SelectMany(s => s.Matches).Where(m => matchIds.Contains(m.Id)).ToList();
            var names = await GetTeamNames(uid, matches.SelectMany(m => new[] { m.TeamIdA, m.TeamIdB }).Distinct().ToArray(), context);
            return matches.Where(m => names.ContainsKey(m.TeamIdA) && names.ContainsKey(m.TeamIdB))
                .Select(m => new KnownMatch(m.Id, m.TeamIdA, m.TeamIdB, names[m.TeamIdA], names[m.TeamIdB])).ToList();
        }

        private const string REMINDERS = "reminders";
        private static readonly (int Minutes, string Text)[] _delays = [(20, PushService.SOON_20), (45, PushService.SOON_45)];
        // after a restart of the server, a reminder a little late is still useful
        private static readonly TimeSpan _maxLate = TimeSpan.FromMinutes(5);
        private readonly HashSet<(int Id, DateTime Time, int Minutes)> _reminded = [];

        // called every 30 seconds: the times are kept in memory, a query would keep the serverless database awake
        public async Task SendReminders(CJoliContext context, CancellationToken ct)
        {
            var now = DateExtension.FrenchNow;
            var times = await _memoryCache.GetOrCreateAsync(REMINDERS, _ => context.Match
                .Where(m => !m.Done && m.Time > now).Select(m => new { m.Id, m.Time }).ToDictionaryAsync(m => m.Id, m => m.Time, ct));
            foreach (var (minutes, text) in _delays)
            {
                var due = times!.Where(m => m.Value.AddMinutes(-minutes) <= now && now < m.Value.AddMinutes(-minutes) + _maxLate && !_reminded.Contains((m.Key, m.Value, minutes)))
                    .Select(m => m.Key).ToArray();
                if (due.Length == 0)
                {
                    continue;
                }
                var matches = await context.Match
                    .Where(m => due.Contains(m.Id) && !m.Done && !m.MatchEvents.Any(e => e.Type != MatchEventType.Note))
                    .Select(m => new { m.Id, m.Time, m.Location, m.Squad!.Phase.Tourney.Uid }).ToListAsync(ct);
                foreach (var group in matches.GroupBy(m => m.Uid))
                {
                    foreach (var known in await GetKnownMatches(group.Key, group.Select(m => m.Id).ToArray(), context))
                    {
                        var match = group.Single(m => m.Id == known.Id);
                        await _pushService.Send(
                            known.TeamIds,
                            $"match-{known.Id}",
                            Join(text, match.Location),
                            $"{match.Time:HH:mm} · {known.NameA} - {known.NameB}",
                            $"{group.Key}/match/{known.Id}",
                            ct,
                            topic: PushService.GetReminderTopic(minutes),
                            seconds: minutes * 60);
                    }
                }
                _reminded.RemoveWhere(m => m.Time < now);
                _reminded.UnionWith(due.Select(id => (id, times![id], minutes)));
            }
        }

        private static string Join(params string?[] texts) => string.Join(" · ", texts.Where(text => !string.IsNullOrEmpty(text)));

        // to call before a change of the times, then NotifyMoved after it
        public async Task<List<ScheduledMatch>> GetSchedule(string uid, CJoliContext context, CancellationToken ct) =>
            await context.Match.Where(m => !m.Done && m.Squad!.Phase.Tourney.Uid == uid)
                .Select(m => new ScheduledMatch(m.Id, m.Time, m.Location)).ToListAsync(ct);

        public void NotifyMoved(string uid, List<ScheduledMatch> before, CJoliContext context)
        {
            _memoryCache.Remove(REMINDERS);
            RunThread((CJoliContext context) => NotifyMovedTeams(uid, before, context), context);
        }

        // one message by team, for its next match: an organizer often moves all the matches of a rink
        private async Task NotifyMovedTeams(string uid, List<ScheduledMatch> before, CJoliContext context)
        {
            var now = DateExtension.FrenchNow;
            var start = await context.Tourneys.Where(t => t.Uid == uid).Select(t => t.StartTime).SingleAsync();
            // before the tourney, the organizer still prepares it
            if (start.Date > now.Date && _configuration["PushAnyDay"] != "true")
            {
                return;
            }
            var old = before.ToDictionary(m => m.Id);
            var moved = (await GetSchedule(uid, context, CancellationToken.None))
                .Where(m => m.Time > now && old.TryGetValue(m.Id, out var o) && (o.Time != m.Time || (o.Location ?? "") != (m.Location ?? "")))
                .ToDictionary(m => m.Id);
            if (moved.Count == 0)
            {
                return;
            }
            var matches = (await GetKnownMatches(uid, moved.Keys.ToArray(), context)).OrderBy(m => moved[m.Id].Time).ToList();
            var teams = matches.SelectMany(m => m.TeamIds).Distinct()
                .Select(id => (Id: id, Matches: matches.Where(m => m.TeamIds.Contains(id)).ToList()));
            foreach (var group in teams.GroupBy(t => (Match: t.Matches[0], IsAlone: t.Matches.Count == 1)))
            {
                var match = group.Key.Match;
                var (from, to) = (old[match.Id], moved[match.Id]);
                string GetDay(DateTime time) => time.Date == now.Date ? "" : $"{time:dd/MM} ";
                await _pushService.Send(
                    group.Select(t => t.Id).ToArray(),
                    $"match-{match.Id}",
                    $"{match.NameA} - {match.NameB}",
                    $"{Join(group.Key.IsAlone ? PushService.MOVED : PushService.ALL_MOVED, $"{GetDay(to.Time)}{to.Time:HH:mm}", to.Location)} ({Join($"{GetDay(from.Time)}{from.Time:HH:mm}", from.Location)})",
                    $"{uid}/match/{match.Id}",
                    CancellationToken.None);
            }
        }

        private static (int A, int B) CountGoals(IEnumerable<MatchEvent> events)
        {
            var goals = events.Where(e => e.Type == MatchEventType.Goal).ToList();
            return (goals.Count(e => e.Team == "A"), goals.Count(e => e.Team == "B"));
        }

        // goal: null for a correction. hasSound: the first goal, a tie or a new leader, else the phones would ring 20 times
        private async Task NotifyGoal(int matchId, MatchEventDto? goal, bool hasSound, CJoliContext context)
        {
            var match = await context.Match.Where(m => m.Id == matchId).Select(m => new { m.Time, m.Done, m.Squad!.Phase.Tourney.Uid }).SingleAsync();
            if (match.Done || !IsNews(match.Time) || (await GetKnownMatches(match.Uid, [matchId], context)).SingleOrDefault() is not { } teams)
            {
                return;
            }
            // the last score, also when two goals are sent at the same time
            var (a, b) = CountGoals(await context.MatchEvent.Where(e => e.Match.Id == matchId).ToListAsync());
            string score = $"{teams.NameA} {a} - {b} {teams.NameB}";
            Task Send(int[] teamIds, string title, string body, int? exceptTeamId = null) => _pushService.Send(
                teamIds, $"match-{matchId}", title, body, $"{match.Uid}/match/{matchId}", CancellationToken.None,
                hasSound ? PushService.GOALS : PushService.QUIET_GOALS, PushService.GOALS_TOPIC, exceptTeamId);
            if (goal == null)
            {
                await Send(teams.TeamIds, score, PushService.CORRECTED);
                return;
            }
            var (scorer, other) = goal.Team == "A" ? (teams.TeamIdA, teams.TeamIdB) : (teams.TeamIdB, teams.TeamIdA);
            string? minute = goal.Minute > 0 ? $"{goal.Minute}'" : null;
            // the number, never the name of a child
            string details = Join(goal.Player > 0 ? $"#{goal.Player}" : null, minute);
            await Send([scorer], Join(PushService.GOAL, score), details);
            await Send([other], score, Join(PushService.OTHER_GOAL, minute), scorer);
        }

        public async Task SaveAnnouncement(string uid, string? text, CJoliContext context, CancellationToken ct)
        {
            var tourney = await context.Tourneys.Include(t => t.Teams).SingleOrDefaultAsync(t => t.Uid == uid, ct) ?? throw new NotFoundException("Tourney", uid);
            text = text?.Trim();
            tourney.Announcement = string.IsNullOrEmpty(text) ? null : text;
            tourney.AnnouncementTime = tourney.Announcement == null ? null : DateExtension.FrenchNow;
            await context.SaveChangesAsync(ct);
            _memoryCache.Remove("tourneys");
            RefreshRanking(uid);
            if (tourney.Announcement != null)
            {
                // not awaited: the organizer does not wait for Firebase
                _ = _pushService.Send(tourney.Teams.Select(t => t.Id).ToList(), $"news-{uid}", tourney.Name, tourney.Announcement, uid, CancellationToken.None);
            }
        }

        public void NotifyMatch(int matchId, CJoliContext context) =>
            RunThread((CJoliContext context) => NotifyTeams(matchId, context), context);

        // the phones which follow one of the teams: the match starts, or is done
        private async Task NotifyTeams(int matchId, CJoliContext context)
        {
            var match = await context.Match.Where(m => m.Id == matchId).Select(m => new
            {
                m.Time,
                m.Location,
                m.Done,
                m.ScoreA,
                m.ScoreB,
                m.Squad!.Phase.Tourney.Uid,
            }).SingleAsync();
            if (!IsNews(match.Time) || (await GetKnownMatches(match.Uid, [matchId], context)).SingleOrDefault() is not { } teams)
            {
                return;
            }
            string start = string.IsNullOrEmpty(match.Location) ? PushService.START : $"{PushService.START} · {match.Location}";
            await _pushService.Send(
                teams.TeamIds,
                $"match-{matchId}",
                match.Done ? $"{teams.NameA} {match.ScoreA} - {match.ScoreB} {teams.NameB}" : $"{teams.NameA} - {teams.NameB}",
                match.Done ? PushService.END : start,
                $"{match.Uid}/match/{matchId}",
                CancellationToken.None);
        }

        public async Task UpdateMatch(MatchDto dto, string? login, string uuid, CJoliContext context, CancellationToken ct, ScoreEntrySource? source = null)
        {
            User? user = login == null ? null : await GetUserWithConfigMatch(login, uuid, context, ct);
            Match? match = await context.Match.SingleOrDefaultAsync(m => m.Id == dto.Id && m.Squad!.Phase.Tourney.Uid == uuid, ct);
            if (match == null)
            {
                throw new NotFoundException("Match", dto.Id);
            }
            bool isOfficial = IsOfficial(user, uuid, source);
            if (isOfficial)
            {
                match.PenaltyA = dto.PenaltyA;
                match.PenaltyB = dto.PenaltyB;
            }
            await context.SaveChangesAsync(ct);
            ClearCache(uuid, user, isOfficial);
        }

        public async Task MoveMatch(string uuid, int matchId, MoveMatchDto dto, CJoliContext context, CancellationToken ct)
        {
            var matches = await context.Match
                .Include(m => m.Squad).ThenInclude(s => s!.Phase).ThenInclude(p => p.Tourney)
                .Where(m => m.Squad!.Phase.Tourney.Uid == uuid && !m.Done)
                .ToListAsync(ct);
            Match match = matches.SingleOrDefault(m => m.Id == matchId) ?? throw new NotFoundException("Match", matchId);
            // Tournify overwrites the times
            if (!string.IsNullOrEmpty(match.Tourney!.Tournify))
            {
                throw new IllegalArgumentException("Tournify");
            }
            if (dto.Time.Date != match.Time.Date)
            {
                throw new IllegalArgumentException("Time");
            }
            // from the time in the database: the same request sent twice moves nothing more
            var delay = dto.Time - match.Time;
            var schedule = matches.Select(m => new ScheduledMatch(m.Id, m.Time, m.Location)).ToList();
            if (dto.WithNext)
            {
                matches.Where(m => m.Time > match.Time && m.Time.Date == match.Time.Date && (m.Location ?? "") == (match.Location ?? ""))
                    .ToList().ForEach(m => m.Time += delay);
            }
            match.Time = dto.Time;
            match.Location = dto.Location;
            await context.SaveChangesAsync(ct);
            ClearCache(uuid, null, true);
            _serverService.UpdateRanking(uuid);
            NotifyMoved(uuid, schedule, context);
        }

        private async Task<Match> GetMatchInProgress(string uuid, int matchId, CJoliContext context, CancellationToken ct)
        {
            Match? match = await context.Match
                .Include(m => m.MatchEvents)
                .Include(m => m.Squad).ThenInclude(s => s!.Phase).ThenInclude(p => p.Tourney)
                .SingleOrDefaultAsync(m => m.Id == matchId && m.Squad!.Phase.Tourney.Uid == uuid, ct);
            if (match == null)
            {
                throw new NotFoundException("Match", matchId);
            }
            // the final score is saved: the sheet has to stay equal to it.
            // Tournify can give it before the sheet is complete, then the sheet follows
            if (match.Done && string.IsNullOrEmpty(match.Squad!.Phase.Tourney.Tournify))
            {
                throw new AlreadyException($"Match {matchId} is done");
            }
            return match;
        }

        public async Task SaveMatchEvent(string uuid, int matchId, MatchEventDto dto, CJoliContext context, CancellationToken ct)
        {
            if (dto.Team == null && dto.Type is not (MatchEventType.Note or MatchEventType.Start))
            {
                throw new IllegalArgumentException("Team");
            }
            Match match = await GetMatchInProgress(uuid, matchId, context, ct);
            // a note can be written before the match
            var before = CountGoals(match.MatchEvents);
            bool isStart = !match.Done && dto.Type != MatchEventType.Note && match.MatchEvents.All(e => e.Type == MatchEventType.Note);
            MatchEvent? matchEvent;
            if (dto.Id == 0)
            {
                matchEvent = new MatchEvent() { Match = match };
                match.MatchEvents.Add(matchEvent);
            }
            else
            {
                matchEvent = match.MatchEvents.SingleOrDefault(e => e.Id == dto.Id);
                if (matchEvent == null)
                {
                    throw new NotFoundException("MatchEvent", dto.Id);
                }
            }
            CountPenalty(match, matchEvent, -1);
            matchEvent.Type = dto.Type;
            matchEvent.Team = dto.Team;
            matchEvent.Minute = dto.Minute;
            matchEvent.Player = dto.Player;
            matchEvent.Assist1 = dto.Assist1;
            matchEvent.Assist2 = dto.Assist2;
            matchEvent.Duration = dto.Duration;
            matchEvent.Text = dto.Text;
            CountPenalty(match, matchEvent, 1);
            await SaveMatchSheet(uuid, context, ct);
            var after = CountGoals(match.MatchEvents);
            bool isGoal = after.A + after.B > before.A + before.B;
            // the start of the match already rings
            bool hasSound = isGoal && !isStart && Math.Sign(after.A - after.B) != Math.Sign(before.A - before.B);
            RunThread(async (CJoliContext context) =>
            {
                if (isStart)
                {
                    await NotifyTeams(matchId, context);
                }
                if (after != before)
                {
                    await NotifyGoal(matchId, isGoal ? dto : null, hasSound, context);
                }
            }, context);
        }

        public async Task RemoveMatchEvent(string uuid, int matchId, int eventId, CJoliContext context, CancellationToken ct)
        {
            Match match = await GetMatchInProgress(uuid, matchId, context, ct);
            MatchEvent? matchEvent = match.MatchEvents.SingleOrDefault(e => e.Id == eventId);
            // already removed by another admin: nothing to do
            if (matchEvent != null)
            {
                CountPenalty(match, matchEvent, -1);
                context.Remove(matchEvent);
                await SaveMatchSheet(uuid, context, ct);
                if (matchEvent.Type == MatchEventType.Goal)
                {
                    RunThread((CJoliContext context) => NotifyGoal(matchId, null, false, context), context);
                }
            }
        }

        // added to the counter of the match, which an admin can also change by hand
        private static void CountPenalty(Match match, MatchEvent matchEvent, int count)
        {
            if (matchEvent.Type != MatchEventType.Penalty)
            {
                return;
            }
            if (matchEvent.Team == "A")
            {
                match.PenaltyA = Math.Max(0, match.PenaltyA + count);
            }
            else
            {
                match.PenaltyB = Math.Max(0, match.PenaltyB + count);
            }
        }

        private async Task SaveMatchSheet(string uuid, CJoliContext context, CancellationToken ct)
        {
            await context.SaveChangesAsync(ct);
            RefreshRanking(uuid);
        }

        public void RefreshRanking(string uuid)
        {
            _memoryCache.Remove(uuid);
            _serverService.UpdateRanking(uuid);
        }

        private async Task NotifyWebhook(Match match)
        {
            if (match.HasWebhook)
            {
                var tourney = match.Tourney!;
                var webhook = JsonSerializer.Deserialize<TourneyWebhook>(tourney.WebhookConfig!);
                if (webhook?.Url != null)
                {
                    HttpClient client = new HttpClient();
                    var dto = match.ToWebhookDto();
                    await client.PostAsJsonAsync(webhook.Url, dto);
                }
            }
        }

        private void RunThread(Func<CJoliContext, Task> callback, CJoliContext context)
        {
            if (_configuration.GetValue<string>("IsTesting") == "true")
            {
                callback(context);
            }
            else
            {
                Task.Run(async () =>
                {
                    using (var scope = _service.CreateScope())
                    {
                        var newContext = scope.ServiceProvider.GetService<CJoliContext>();
                        if (newContext != null)
                        {
                            try
                            {
                                await callback(newContext);
                            }
                            catch (Exception ex)
                            {
                                _logger.LogError(ex, "Error executing background task.");
                            }
                        }
                    }
                });
            }
        }

        private void UpsertUserMatch(MatchDto dto, Match match, User? user)
        {
            UserMatch? userMatch = match.UserMatches.OrderByDescending(u => u.LogTime).FirstOrDefault(u => u.User == user);
            if (userMatch == null)
            {
                userMatch = new UserMatch() { Match = match, User = user };
                match.UserMatches.Add(userMatch);
            }
            if (dto.ForfeitA || dto.ForfeitB)
            {
                userMatch.ForfeitA = dto.ForfeitA;
                userMatch.ForfeitB = dto.ForfeitB;
                userMatch.ScoreA = 0;
                userMatch.ScoreB = 0;
            }
            userMatch.ScoreA = dto.ScoreA;
            userMatch.ScoreB = dto.ScoreB;
            userMatch.LogTime = DateExtension.FrenchNow;
        }

        // withSheet: without its events, else a match cleared by mistake stays live
        public async Task ClearMatch(MatchDto dto, string? login, string uuid, CJoliContext context, CancellationToken ct, ScoreEntrySource? source = null, bool withSheet = false)
        {
            Stopwatch sw = Stopwatch.StartNew();
            User? user = login == null ? null : await GetUserWithConfigMatch(login, uuid, context, ct);
            Match? match = await context.Match
                .Include(m => m.UserMatches.Where(u => u.User == user))
                .Include(m => m.PositionA).ThenInclude(p => p.Team).ThenInclude(t => t != null ? t.MatchResults : null)
                .Include(m => m.PositionB).ThenInclude(p => p.Team).ThenInclude(t => t != null ? t.MatchResults : null)
                .Include(m => m.Squad).ThenInclude(s => s!.Phase).ThenInclude(p => p.Tourney)
                .Include(m => m.UserMatches)
                .Include(m => m.ScoreEntries)
                .Include(m => m.MatchEvents)
                .Include(m => m.MatchResults)
                .SingleOrDefaultAsync(m => m.Id == dto.Id && m.Squad!.Phase.Tourney.Uid == uuid, ct);


            if (match == null)
            {
                throw new NotFoundException("Match", dto.Id);
            }
            bool isOfficial = IsOfficial(user, uuid, source);
            // a match started by mistake has only a sheet
            if (isOfficial && (match.Done || (withSheet && match.MatchEvents.Count > 0)))
            {
                if (match.Done)
                {
                    foreach (var entry in match.ScoreEntries)
                    {
                        entry.IsCancelled = true;
                    }
                }
                match.Done = false;
                match.ScoreA = 0;
                match.ScoreB = 0;
                match.ForfeitA = false;
                match.ForfeitB = false;
                if (withSheet)
                {
                    foreach (var matchEvent in match.MatchEvents)
                    {
                        CountPenalty(match, matchEvent, -1);
                        context.Remove(matchEvent);
                    }
                }

                foreach (var matchResult in match.MatchResults)
                {
                    context.Remove(matchResult);
                }
                foreach (var userMatch in match.UserMatches)
                {
                    ResetBetScore(userMatch);
                }
                await NotifyWebhook(match);
            }
            else if (user != null)
            {
                List<UserMatch> userMatches = match.UserMatches.Where(u => u.User == user).ToList();
                foreach (var userMatch in userMatches)
                {
                    context.Remove(userMatch);
                }
            }
            await context.SaveChangesAsync(ct);
            ClearCache(uuid, user, isOfficial);
            RunThread(async (CJoliContext context) => await UpdateEstimate(uuid, login, isOfficial, context, new CancellationToken()), context);

            if (isOfficial || user.IsAdmin(uuid))
            {
                _serverService.UpdateRanking(uuid);
            }
            _logger.LogInformation($"Time[ClearMatch]:{sw.ElapsedMilliseconds}ms");

        }

        public void SaveMatchResult(Position position, Position positionAgainst, Match match, int scoreA, int scoreB)
        {
            Team? team = position.Team;
            Team? teamAgainst = positionAgainst.Team;
            if (team == null || teamAgainst == null || match.ForfeitA || match.ForfeitB)
            {
                return;
            }
            MatchResult? matchResult = team.MatchResults.SingleOrDefault(m => m.Match == match);
            if (matchResult == null)
            {
                matchResult = new MatchResult() { Team = team, TeamAgainst = teamAgainst, Match = match };
                team.MatchResults.Add(matchResult);
            }
            matchResult.Team = team;
            matchResult.TeamAgainst = teamAgainst;
            // the winner of a draw: after the shootout
            bool isDraw = scoreA == scoreB;
            bool isWin = scoreA > scoreB || (isDraw && match.Winner == position);
            bool isLoss = scoreA < scoreB || (isDraw && match.Winner == positionAgainst);
            matchResult.Win = isWin ? 1 : 0;
            matchResult.Neutral = !isWin && !isLoss ? 1 : 0;
            matchResult.Loss = isLoss ? 1 : 0;
            matchResult.GoalFor = scoreA;
            matchResult.GoalAgainst = scoreB;
            matchResult.GoalDiff = scoreA - scoreB;
            matchResult.ShutOut = scoreB == 0 ? 1 : 0;
        }

        public async Task SaveUserConfig(string uuid, string? login, UserConfigDto dto, CJoliContext context, CancellationToken ct)
        {
            Tourney? tourney = await context.Tourneys.Include(t => t.Teams).SingleOrDefaultAsync(t => t.Uid == uuid, ct);
            if (tourney == null)
            {
                throw new NotFoundException("Touney", uuid);
            }
            User? user = await GetUserWithConfig(login, uuid, context, ct);
            if (user == null)
            {
                throw new NotFoundException("User", login ?? "no login");
            }
            await _userService.SaveUserConfig(tourney, user, dto, context, ct);
            ClearCache(uuid, user, context);
        }

        public async Task UpdateEvent(string uuid, EventDto dto, CJoliContext context, CancellationToken ct)
        {
            Event evt = context.Tourneys.Where(t => t.Uid == uuid).SelectMany(t => t.Phases).SelectMany(p => p.Events).Single(e => e.Id == dto.Id);
            bool isChanged = evt.Datas != dto.Datas;
            evt.Datas = dto.Datas;
            await context.SaveChangesAsync(ct);
            RefreshRanking(uuid);
            if (isChanged)
            {
                RunThread((CJoliContext context) => NotifyEvent(uuid, evt.Id, context), context);
            }
        }

        // the site saves the scores as text
        private record EventResult(bool Done, int? ScoreA, int? ScoreB, int? First, int? Second, int? Third);

        // the phones which follow one of the teams: the score of a friendly match, or the podium of a contest
        private async Task NotifyEvent(string uuid, int eventId, CJoliContext context)
        {
            var ranking = await CreateRanking(uuid, null, false, context, CancellationToken.None);
            var phases = ranking.Tourney!.Phases;
            var evt = phases.SelectMany(p => p.Events).Single(e => e.Id == eventId);
            var result = evt.Datas == null ? null : JsonSerializer.Deserialize<EventResult>(evt.Datas, JsonSerializerOptions.Web);
            if (result?.Done != true || !IsNews(evt.Time))
            {
                return;
            }
            int[] teamIds;
            Func<Dictionary<int, string>, (string Title, string Body)> getText;
            if (evt.EventType == EventType.Friendly && evt.PositionIds.Count == 2)
            {
                var positions = phases.SelectMany(p => p.Squads).SelectMany(s => s.Positions).ToDictionary(p => p.Id, p => p.TeamId);
                teamIds = evt.PositionIds.Select(id => positions.GetValueOrDefault(id)).ToArray();
                getText = names => ($"{names[teamIds[0]]} {result.ScoreA ?? 0} - {result.ScoreB ?? 0} {names[teamIds[1]]}", PushService.FRIENDLY_END);
            }
            else if (evt.EventType == EventType.Competition)
            {
                var podium = new[] { ("🥇", result.First ?? 0), ("🥈", result.Second ?? 0), ("🥉", result.Third ?? 0) }.Where(p => p.Item2 != 0).ToList();
                teamIds = podium.Select(p => p.Item2).Distinct().ToArray();
                getText = names => (evt.Name, string.Join(" ", podium.Select(p => $"{p.Item1} {names[p.Item2]}")));
            }
            else
            {
                return;
            }
            var names = await GetTeamNames(uuid, teamIds, context);
            // a team of a next phase is not known yet
            if (teamIds.Length == 0 || teamIds.Any(id => !names.ContainsKey(id)))
            {
                return;
            }
            var (title, body) = getText(names);
            await _pushService.Send(teamIds, $"event-{eventId}", title, body, uuid, CancellationToken.None);
        }


        public async Task ClearSimulations(int[] ids, string login, string uuid, CJoliContext context, CancellationToken ct)
        {
            User user = await GetUserWithConfigMatch(login, uuid, context, ct);
            var userMatches = user.UserMatches.Where(u => ids.Contains(u.Id));
            foreach (var userMatch in userMatches)
            {
                context.Remove(userMatch);
            }
            await context.SaveChangesAsync(ct);
            ClearCache(uuid, user, context);
        }

        public async Task UpdatePosition(string uuid, PositionDto positionDto, CJoliContext context, CancellationToken ct)
        {
            Position position = context.Position.Single(p => p.Id == positionDto.Id && p.Squad!.Phase.Tourney.Uid == uuid);
            position.Penalty = positionDto.Penalty;
            await context.SaveChangesAsync(ct);
            _memoryCache.Remove(uuid);
            _memoryCache.Remove("teamScores");
        }

        private async Task LoadRosters(RankingDto dto, Tourney tourney, CJoliContext context, CancellationToken ct)
        {
            var teams = dto.Tourney!.Teams;
            var teamIds = teams.Select(t => t.Id).ToList();
            var players = await context.TeamPlayer
                .Where(p => teamIds.Contains(p.Team.Id) && p.Category == tourney.Category)
                .OrderBy(p => p.Number)
                .Select(p => new
                {
                    TeamId = p.Team.Id,
                    Player = new TeamPlayerDto() { Id = p.Id, PlayerId = p.Player.Id, Name = p.Player.Name, Number = p.Number, EndDate = p.EndDate, TourneyNumber = p.TourneyPlayers.Where(t => t.Tourney.Id == tourney.Id).Select(t => t.Number).FirstOrDefault(), IsAbsent = p.TourneyPlayers.Any(t => t.Tourney.Id == tourney.Id && t.IsAbsent) }
                })
                .ToListAsync(ct);
            teams.ForEach(t => t.Roster = players.Where(p => p.TeamId == t.Id).Select(p => p.Player).ToList());
        }

        public async Task<List<PlayerDto>> ListPlayers(CJoliContext context, CancellationToken ct)
        {
            return await context.Player.OrderBy(p => p.Name)
                .Select(p => new PlayerDto() { Id = p.Id, Name = p.Name, Teams = p.TeamPlayers.Select(t => t.Team.Name + " " + t.Category).ToList() })
                .ToListAsync(ct);
        }

        // the ranking of an anonymous visitor: nothing of a tourney not visible yet
        public async Task<TourneyResultDto> GetTourneyResult(string uuid, int teamId, CJoliContext context, CancellationToken ct)
        {
            var ranking = await CreateRanking(uuid, null, false, context, ct);
            var score = ranking.Scores!.ScoreTeams.GetValueOrDefault(teamId);
            return new TourneyResultDto()
            {
                Place = GetPlace(ranking, teamId),
                Total = ranking.Tourney!.Ranks.Count,
                Game = score?.Game ?? 0,
                Win = score?.Win ?? 0,
                Neutral = score?.Neutral ?? 0,
                Loss = score?.Loss ?? 0
            };
        }

        // same places as getPlace on the web
        public static int? GetPlace(RankingDto ranking, int teamId)
        {
            var tourney = ranking.Tourney!;
            var squads = tourney.Phases.SelectMany(p => p.Squads).ToList();
            // in a past tourney, a match never scored does not hide the places
            bool isOver = DateExtension.FrenchNow.Date > tourney.EndTime.Date;
            foreach (var rank in tourney.Ranks.OrderBy(r => r.Order))
            {
                var squad = squads.SingleOrDefault(s => s.Id == rank.SquadId);
                var score = ranking.Scores!.ScoreSquads.SingleOrDefault(s => s.SquadId == rank.SquadId)?.Scores.ElementAtOrDefault(rank.Value - 1);
                int? positionId = squad?.Type == SquadType.Bracket
                    ? GetBracketPosition(squad, rank.Value, score)
                    : score?.Game > 0 && (isOver || squad!.Matches.All(m => m.Done)) ? score.PositionId : null;
                if (positionId != null && squad!.Positions.Any(p => p.Id == positionId && p.TeamId == teamId))
                {
                    return rank.Order;
                }
            }
            return null;
        }

        // each final gives two places: 1 and 2, then 3 and 4...
        private static int? GetBracketPosition(SquadDto squad, int value, Score? score)
        {
            var match = squad.Matches.Where(m => m.MatchType == Models.MatchType.Final).OrderBy(m => m.MatchOrder).ElementAtOrDefault((value - 1) / 2);
            if (match == null || !match.Done)
            {
                return null;
            }
            bool isForfeit = match.ForfeitA || match.ForfeitB;
            bool isWinnerA = isForfeit ? !match.ForfeitA : match.ScoreA > match.ScoreB || (match.ScoreA == match.ScoreB && match.WinnerA);
            bool isWinnerB = isForfeit ? match.ForfeitA : match.ScoreB > match.ScoreA || (match.ScoreA == match.ScoreB && match.WinnerB);
            if (!isWinnerA && !isWinnerB)
            {
                // a draw without a winner
                return score?.PositionId;
            }
            return isWinnerA == (value % 2 == 1) ? match.PositionIdA : match.PositionIdB;
        }

        // like the scores of the teams: the tourneys of the same category
        public async Task<List<PlayerHistoryDto>> ListPlayerHistory(string uuid, int teamId, CJoliContext context, CancellationToken ct)
        {
            var (tourney, _) = await GetTourneyTeam(uuid, teamId, context, ct);
            var tourneys = await context.Tourneys
                .Where(t => t.Category == tourney.Category && t.Teams.Any(x => x.Id == teamId) && (t.DisplayTime == null || t.DisplayTime <= DateTime.Now))
                .OrderBy(t => t.StartTime)
                .Select(t => new { t.Id, t.Season, t.StartTime, Players = t.TeamDatas.Where(d => d.Team.Id == teamId).Select(d => d.Players).FirstOrDefault() })
                .ToListAsync(ct);
            var ids = tourneys.Select(t => t.Id).ToList();
            var events = await context.MatchEvent
                .Where(e => ids.Contains(e.Match.Squad!.Phase.Tourney.Id)
                    && ((e.Team == "A" && e.Match.PositionA.Team!.Id == teamId) || (e.Team == "B" && e.Match.PositionB.Team!.Id == teamId)))
                .Select(e => new { TourneyId = e.Match.Squad!.Phase.Tourney.Id, Event = e })
                .ToListAsync(ct);
            var numbers = await context.TourneyPlayer
                .Where(p => ids.Contains(p.Tourney.Id) && p.TeamPlayer.Team.Id == teamId && p.TeamPlayer.Category == tourney.Category)
                .Select(p => new { TourneyId = p.Tourney.Id, p.TeamPlayer.Id, p.Number, p.IsAbsent })
                .ToListAsync(ct);
            return tourneys.Select(t => new PlayerHistoryDto()
            {
                Season = t.Season,
                StartTime = t.StartTime,
                Players = t.Players,
                Numbers = numbers.Where(n => n.TourneyId == t.Id && n.Number != null).ToDictionary(n => n.Id, n => n.Number!.Value),
                Absents = numbers.Where(n => n.TourneyId == t.Id && n.IsAbsent).Select(n => n.Id).ToList(),
                Events = events.Where(e => e.TourneyId == t.Id).Select(e => e.Event.ToDto()).ToList()
            }).ToList();
        }

        private async Task<(Tourney, Team)> GetTourneyTeam(string uuid, int teamId, CJoliContext context, CancellationToken ct)
        {
            Tourney? tourney = await context.Tourneys.Include(t => t.Teams).SingleOrDefaultAsync(t => t.Uid == uuid, ct);
            if (tourney == null)
            {
                throw new NotFoundException("Tourney", uuid);
            }
            Team? team = tourney.Teams.SingleOrDefault(t => t.Id == teamId);
            if (team == null)
            {
                throw new NotFoundException("Team", teamId);
            }
            return (tourney, team);
        }

        private async Task<TeamPlayer> GetTeamPlayer(Tourney tourney, int teamId, int id, CJoliContext context, CancellationToken ct)
        {
            TeamPlayer? teamPlayer = await context.TeamPlayer.Include(p => p.Player).ThenInclude(p => p.TeamPlayers)
                .Include(p => p.TourneyPlayers).ThenInclude(p => p.Tourney)
                .Include(p => p.Team)
                .SingleOrDefaultAsync(p => p.Id == id && p.Team.Id == teamId && p.Category == tourney.Category, ct);
            return teamPlayer ?? throw new NotFoundException("TeamPlayer", id);
        }

        public async Task SaveTeamPlayer(string uuid, int teamId, TeamPlayerDto dto, CJoliContext context, CancellationToken ct)
        {
            var (tourney, team) = await GetTourneyTeam(uuid, teamId, context, ct);
            // two players share a number only if they leave the team at different dates
            if (await context.TeamPlayer.AnyAsync(p => p.Id != dto.Id && p.Team.Id == teamId && p.Category == tourney.Category && p.Number == dto.Number && p.EndDate == dto.EndDate, ct))
            {
                throw new AlreadyException($"Number {dto.Number} is used");
            }
            var name = dto.Name?.Trim();
            if (string.IsNullOrEmpty(name) && (dto.Id != 0 || dto.PlayerId == 0))
            {
                throw new IllegalArgumentException("Name");
            }
            TeamPlayer teamPlayer;
            if (dto.Id != 0)
            {
                teamPlayer = await GetTeamPlayer(tourney, teamId, dto.Id, context, ct);
                teamPlayer.Player.Name = name!;
            }
            else
            {
                var player = dto.PlayerId == 0
                    ? new Player() { Name = name! }
                    : await context.Player.SingleOrDefaultAsync(p => p.Id == dto.PlayerId, ct) ?? throw new NotFoundException("Player", dto.PlayerId);
                teamPlayer = new TeamPlayer() { Player = player, Team = team, Category = tourney.Category };
                context.TeamPlayer.Add(teamPlayer);
            }
            var tourneyNumber = teamPlayer.TourneyPlayers.SingleOrDefault(p => p.Tourney.Id == tourney.Id)?.Number;
            if (dto.Id != 0 && teamPlayer.Number != dto.Number)
            {
                await KeepNumber(teamPlayer, teamId, context, ct);
            }
            await SetTourneyPlayer(teamPlayer, tourney, tourneyNumber, dto, context, ct);
            teamPlayer.Number = dto.Number;
            teamPlayer.EndDate = dto.EndDate;
            await context.SaveChangesAsync(ct);
            await ClearPlayerCache(uuid, teamPlayer.Player.Id, teamId, context, ct);
        }

        // the events only have the number: the tourneys where it was used keep it
        private async Task KeepNumber(TeamPlayer teamPlayer, int teamId, CJoliContext context, CancellationToken ct)
        {
            var number = teamPlayer.Number;
            var tourneys = await context.Tourneys
                .Where(t => t.Category == teamPlayer.Category && context.MatchEvent.Any(e => e.Match.Squad!.Phase.Tourney.Id == t.Id
                    && (e.Player == number || e.Assist1 == number || e.Assist2 == number)
                    && ((e.Team == "A" && e.Match.PositionA.Team!.Id == teamId) || (e.Team == "B" && e.Match.PositionB.Team!.Id == teamId))))
                .ToListAsync(ct);
            foreach (var tourney in tourneys)
            {
                bool isActive = teamPlayer.EndDate == null || teamPlayer.EndDate >= DateOnly.FromDateTime(tourney.StartTime);
                var tourneyPlayer = teamPlayer.TourneyPlayers.SingleOrDefault(p => p.Tourney.Id == tourney.Id);
                if (isActive && tourneyPlayer == null)
                {
                    teamPlayer.TourneyPlayers.Add(new TourneyPlayer() { TeamPlayer = teamPlayer, Tourney = tourney, Number = number });
                }
                else if (tourneyPlayer != null && !tourneyPlayer.IsAbsent)
                {
                    tourneyPlayer.Number ??= number;
                }
            }
        }

        private async Task SetTourneyPlayer(TeamPlayer teamPlayer, Tourney tourney, int? previousNumber, TeamPlayerDto dto, CJoliContext context, CancellationToken ct)
        {
            var current = teamPlayer.TourneyPlayers.SingleOrDefault(p => p.Tourney.Id == tourney.Id);
            // no number asked, none before but one now: just kept by the change of the usual number
            var number = dto.TourneyNumber ?? (previousNumber == null ? current?.Number : null);
            bool isNew = dto.TourneyNumber != previousNumber || current?.IsAbsent == true;
            var start = DateOnly.FromDateTime(tourney.StartTime);
            if (dto.TourneyNumber != null && !dto.IsAbsent && isNew
                && await context.TeamPlayer.AnyAsync(p => p.Id != dto.Id && p.Team.Id == teamPlayer.Team.Id && p.Category == tourney.Category
                    && (p.EndDate == null || p.EndDate >= start)
                    && !p.TourneyPlayers.Any(x => x.Tourney.Id == tourney.Id && x.IsAbsent)
                    && (p.TourneyPlayers.Where(x => x.Tourney.Id == tourney.Id).Select(x => x.Number).FirstOrDefault() ?? p.Number) == dto.TourneyNumber, ct))
            {
                throw new AlreadyException($"Number {dto.TourneyNumber} is used");
            }
            if (number == null && !dto.IsAbsent)
            {
                if (current != null)
                {
                    context.Remove(current);
                }
                return;
            }
            if (current == null)
            {
                current = new TourneyPlayer() { TeamPlayer = teamPlayer, Tourney = tourney };
                teamPlayer.TourneyPlayers.Add(current);
            }
            current.Number = number;
            current.IsAbsent = dto.IsAbsent;
        }

        public async Task RemoveTeamPlayer(string uuid, int teamId, int id, CJoliContext context, CancellationToken ct)
        {
            var (tourney, _) = await GetTourneyTeam(uuid, teamId, context, ct);
            TeamPlayer teamPlayer = await GetTeamPlayer(tourney, teamId, id, context, ct);
            var player = teamPlayer.Player;
            // no name is kept without a team
            context.Remove(player.TeamPlayers.Count == 1 ? player : teamPlayer);
            await context.SaveChangesAsync(ct);
            await ClearPlayerCache(uuid, player.Id, teamId, context, ct);
        }

        // the player is shown in all the tourneys of the teams
        private async Task ClearPlayerCache(string uuid, int playerId, int teamId, CJoliContext context, CancellationToken ct)
        {
            var teamIds = await context.TeamPlayer.Where(p => p.Player.Id == playerId).Select(p => p.Team.Id).ToListAsync(ct);
            teamIds.Add(teamId);
            var uids = await context.Tourneys.Where(t => t.Teams.Any(x => teamIds.Contains(x.Id))).Select(t => t.Uid).ToListAsync(ct);
            uids.ForEach(uid => _memoryCache.Remove(uid));
            _serverService.UpdateRanking(uuid);
        }

        public async Task<Team> UpdateTeam(string uuid, TeamDto teamDto, CJoliContext context, CancellationToken ct)
        {
            Tourney? tourney = await context.Tourneys.Include(t => t.Teams).ThenInclude(t => t.TeamDatas.Where(d => d.Tourney.Uid == uuid)).SingleOrDefaultAsync(t => t.Uid == uuid, ct);
            if (tourney == null)
            {
                throw new NotFoundException("Tourney", uuid);
            }
            Team? team = tourney.Teams.SingleOrDefault(t => t.Id == teamDto.Id);
            if (team == null)
            {
                throw new NotFoundException("Team", teamDto.Id);
            }
            team.Name = teamDto.Name ?? team.Name;
            team.Logo = teamDto.Logo ?? team.Logo;
            team.Youngest = teamDto.Youngest;
            team.ShortName = teamDto.ShortName ?? team.ShortName;
            team.FullName = teamDto.FullName ?? team.FullName;
            team.Alias = !string.IsNullOrEmpty(teamDto.Alias) ? context.Team.SingleOrDefault(t => t.Name == teamDto.Alias) : team.Alias;
            team.PrimaryColor = teamDto.PrimaryColor;
            team.SecondaryColor = teamDto.SecondaryColor;

            TeamData? data = team.TeamDatas.SingleOrDefault();
            if (data == null)
            {
                data = new TeamData() { Team = team, Tourney = tourney };
                team.TeamDatas.Add(data);
            }
            data.Penalty = teamDto.Datas?.Penalty ?? data.Penalty;
            if (teamDto.Datas != null)
            {
                data.Name = string.IsNullOrWhiteSpace(teamDto.Datas.Name) ? null : teamDto.Datas.Name.Trim();
                data.Players = string.IsNullOrWhiteSpace(teamDto.Datas.Players) ? null : teamDto.Datas.Players.Trim();
            }
            await context.SaveChangesAsync(ct);
            _memoryCache.Remove(uuid);
            _memoryCache.Remove("teamScores");
            _memoryCache.Remove("teams");
            return team;
        }

    }

    public class Breaker
    {
        public required string id { get; set; }
        public List<Breaker> children { get; set; } = new List<Breaker>();
    }

}
