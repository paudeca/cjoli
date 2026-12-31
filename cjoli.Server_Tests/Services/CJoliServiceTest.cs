using cjoli.Server;
using cjoli.Server.Dtos;
using cjoli.Server.Exceptions;
using cjoli.Server.Models;
using cjoli.Server.Services;
using cjoli.Server.Services.Rules;
using cjoli.Server.Extensions;
using Microsoft.EntityFrameworkCore.Storage;
using Microsoft.Extensions.Caching.Memory;
using Moq;

namespace cjoli.Server_Tests.Services
{
    [Collection("CJoli")]
    public class CJoliServiceTest : AbstractTest, IDisposable
    {
        private readonly CJoliService _service;
        private readonly Mock<PushService> _push;
        private readonly IMemoryCache _cache;
        private readonly IDbContextTransaction _transaction;

        public CJoliServiceTest(CJoliService service, Mock<PushService> push, IMemoryCache cache, CJoliContext context) : base(context)
        {
            _service = service;
            _push = push;
            _cache = cache;
            _push.Invocations.Clear();
            cache.Remove("uid"); // the ranking of the previous test
            _transaction = _context.Database.BeginTransaction();
        }

        public void Dispose()
        {
            _transaction.Rollback();
        }


        [Fact]
        public async Task ListTourneys_Found()
        {
            //Arrange
            var tourney = CreateTourney();

            //Act
            var tourneys = await _service.ListTourneys(0, _context, new CancellationToken());

            //Assert
            Assert.NotEmpty(tourneys);
            Assert.Single(tourneys);
            var result = tourneys.First();
            Assert.Equal(tourney.Uid, result.Uid);
            Assert.Equal(tourney.Name, result.Name);
        }


        [Fact]
        public async Task GetCache_CalculatedOnce()
        {
            //Arrange
            int count = 0;
            var start = new TaskCompletionSource();
            async Task<string> Create() { count++; await start.Task; return "value"; }

            //Act
            var calls = Enumerable.Range(0, 5).Select(_ => _service.GetCache("once", "once", Create, CancellationToken.None)).ToList();
            start.SetResult();

            //Assert
            Assert.All(await Task.WhenAll(calls), v => Assert.Equal("value", v));
            Assert.Equal(1, count);
        }

        [Fact]
        public async Task GetCache_CalculationNeverEnds()
        {
            //Arrange
            var timeout = _service.LockTimeout;
            _service.LockTimeout = TimeSpan.FromMilliseconds(50);
            try
            {
                _ = _service.GetCache("stuck", "stuck", () => new TaskCompletionSource<string>().Task, CancellationToken.None);

                //Act
                var result = await _service.GetCache("stuck", "stuck", () => Task.FromResult("value"), CancellationToken.None).WaitAsync(TimeSpan.FromSeconds(5));

                //Assert
                Assert.Equal("value", result);
            }
            finally
            {
                _service.LockTimeout = timeout;
            }
        }

        [Fact]
        public async Task GetTourney_NotFound()
        {
            //Act & Assert
            await Assert.ThrowsAsync<NotFoundException>(async () => await _service.GetTourney("", _context, new CancellationToken()));
        }

        [Fact]
        public async Task GetTourney_Found()
        {
            //Arrange
            var tourney = CreateTourney();

            //Act
            var result = await _service.GetTourney(tourney.Uid, _context, new CancellationToken());

            //Assert
            Assert.Same(tourney.Uid, result.Uid);
            Assert.Same(tourney.Name, result.Name);
        }

        [Theory]
        [InlineData(0, 0, 0, 1)]
        [InlineData(1, 0, 0, 1)]
        [InlineData(0, 1, 1, 0)]
        public async Task CreateRanking(int score1, int score2, int rank1, int rank2)
        {
            //Arrange
            var tourney = CreateTourney();
            var user = CreateUser();
            _service.ClearCache(tourney.Uid, user, _context);
            var team1 = Team("team1", tourney);
            var team2 = Team("team2", tourney);
            CreateMatch(tourney, team1, team2, match =>
            {
                match.ScoreA = score1;
                match.ScoreB = score2;
                match.Done = true;
            });
            //Act
            var ct = new CancellationToken();
            var ranking = await _service.CreateRanking(tourney.Uid, user.Login, false, _context, ct);
            //Assert
            Assert.Same(tourney.Uid, ranking.Tourney!.Uid);
            Assert.NotNull(ranking.Scores);
            Assert.NotNull(ranking.Scores.ScoreTourney);
            var FindIndex = (int teamId) => ranking.Scores.ScoreSquads.First().Scores.FindIndex(s => s.TeamId == teamId);
            var team1Rank = FindIndex(team1.Id);
            var team2Rank = FindIndex(team2.Id);
            Assert.True((team1Rank == rank1 && team2Rank == rank2) || (team1Rank == rank2 && team2Rank == rank1));

        }

        [Theory]
        [InlineData(false, 1, 2)]
        // the last match is still to play
        [InlineData(true, null, null)]
        public async Task GetTourneyResult(bool isLive, int? place1, int? place2)
        {
            //Arrange
            var tourney = CreateTourney();
            if (isLive) tourney.EndTime = Tomorrow;
            var team1 = Team("team1", tourney);
            var team2 = Team("team2", tourney);
            CreateMatch(tourney, team1, team2, match =>
            {
                match.ScoreA = 2;
                match.Done = true;
            });
            //Act
            var result1 = await _service.GetTourneyResult(tourney.Uid, team1.Id, _context, CancellationToken.None);
            var result2 = await _service.GetTourneyResult(tourney.Uid, team2.Id, _context, CancellationToken.None);
            //Assert
            Assert.Equal((place1, 2, 1, 1, 0, 0), (result1.Place, result1.Total, result1.Game, result1.Win, result1.Neutral, result1.Loss));
            Assert.Equal((place2, 2, 1, 0, 0, 1), (result2.Place, result2.Total, result2.Game, result2.Win, result2.Neutral, result2.Loss));
        }

        [Theory]
        [InlineData(3, 0, "team1")]
        [InlineData(0, 3, "team2")]
        public async Task SimulateRanking_UntilTheFinal(int scoreA, int scoreB, string winner)
        {
            //Arrange: the teams of the semi come from the ranking, those of the final from the semi
            var tourney = CreateTourney();
            var squad = tourney.Phases.Last().Squads.Single();
            var semi = squad.Matches.Single();
            squad.Type = SquadType.Bracket;
            (semi.MatchType, semi.MatchOrder, semi.Shot) = (cjoli.Server.Models.MatchType.Semi, 1, true);
            Position CreatePosition(bool isWinner) => new() { Name = "final", MatchType = cjoli.Server.Models.MatchType.Semi, MatchOrder = 1, Winner = isWinner };
            var final = new cjoli.Server.Models.Match() { PositionA = CreatePosition(true), PositionB = CreatePosition(false), Time = Tomorrow, MatchType = cjoli.Server.Models.MatchType.Final, MatchOrder = 1, Shot = true };
            squad.Positions.Add(final.PositionA);
            squad.Positions.Add(final.PositionB);
            squad.Matches.Add(final);
            _context.SaveChanges();
            var poolId = tourney.Phases.First().Squads.Single().Matches.Single().Id;
            var winnerId = tourney.Teams.Single(t => t.Name == winner).Id;
            _service.ClearCache(tourney.Uid, CreateUser(), _context);
            //Act
            var ranking = await _service.SimulateRanking(tourney.Uid, null, [
                new() { MatchId = poolId, ScoreA = scoreA, ScoreB = scoreB },
                new() { MatchId = semi.Id, ScoreA = 2, ScoreB = 1 }
            ], _context, CancellationToken.None);
            _context.SaveChanges();
            //Assert
            MatchDto GetMatch(RankingDto dto, int id) => dto.Tourney!.Phases.SelectMany(p => p.Squads).SelectMany(s => s.Matches).Single(m => m.Id == id);
            Assert.Equal(winnerId, GetMatch(ranking, semi.Id).TeamIdA);
            Assert.Equal((2, 1), (GetMatch(ranking, semi.Id).Estimate!.ScoreA, GetMatch(ranking, semi.Id).Estimate!.ScoreB));
            Assert.Equal(winnerId, GetMatch(ranking, final.Id).TeamIdA);
            Assert.NotNull(GetMatch(ranking, final.Id).Estimate);
            // nothing is saved, and the real ranking does not change
            Assert.Empty(_context.MatchEstimate.Where(e => e.Match.Id == poolId || e.Match.Id == final.Id));
            var real = await _service.CreateRanking(tourney.Uid, null, false, _context, CancellationToken.None);
            Assert.Equal(0, GetMatch(real, semi.Id).TeamIdA);
            Assert.False(GetMatch(real, poolId).Done);
            _service.ClearCache(tourney.Uid, CreateUser("ADMIN_uid"), _context);
        }

        [Theory]
        [InlineData(false, 0, 1, 0)]
        [InlineData(true, 1, 0, 0)]
        public async Task GetTeamScore_Shootout(bool hasWinner, int win, int neutral, int loss)
        {
            //Arrange
            var tourney = CreateTourney();
            var team1 = Team("team1", tourney);
            var team2 = Team("team2", tourney);
            var match = CreateMatch(tourney, team1, team2, match =>
            {
                (match.ScoreA, match.ScoreB, match.Done) = (2, 2, true);
            });
            // saved as a draw, and already in the cache
            _service.SaveMatchResult(match.PositionA, match.PositionB, match, 2, 2);
            _service.SaveMatchResult(match.PositionB, match.PositionA, match, 2, 2);
            match.Winner = hasWinner ? match.PositionA : null;
            _context.SaveChanges();
            async Task<(int, int, int)> GetScore(Team team)
            {
                var ranking = await _service.GetTeamScore(team.Id, [], [], _context, CancellationToken.None);
                var score = ranking.Scores!.ScoreTeamsAllTime[team.Id];
                return (score.Win, score.Neutral, score.Loss);
            }
            _service.ClearCache(tourney.Uid, CreateUser(), _context);
            Assert.Equal((0, 1, 0), await GetScore(team1));
            //Act
            await _service.CreateRanking(tourney.Uid, null, false, _context, CancellationToken.None);
            //Assert
            Assert.Equal((win, neutral, loss), await GetScore(team1));
            Assert.Equal((loss, neutral, win), await GetScore(team2));
            _service.ClearCache(tourney.Uid, CreateUser("ADMIN_uid"), _context);
        }

        [Theory]
        [InlineData(3, 2, false, true, 1)]
        [InlineData(2, 3, false, true, 2)]
        // after the shootout
        [InlineData(2, 2, true, true, 2)]
        [InlineData(3, 2, false, false, null)]
        public void GetPlace_Bracket(int scoreA, int scoreB, bool isWinnerB, bool isDone, int? place)
        {
            var ranking = new RankingDto()
            {
                Scores = new ScoresDto(),
                Tourney = new TourneyDto()
                {
                    Ranks = [new RankDto() { SquadId = 1, Order = 1, Value = 1 }, new RankDto() { SquadId = 1, Order = 2, Value = 2 }],
                    Phases = [new PhaseDto() { Name = "phase", Squads = [new SquadDto()
                    {
                        Id = 1,
                        Name = "squad",
                        Type = SquadType.Bracket,
                        Positions = [new PositionDto() { Id = 10, TeamId = 100 }, new PositionDto() { Id = 20, TeamId = 200 }],
                        Matches = [new MatchDto() { MatchType = cjoli.Server.Models.MatchType.Final, PositionIdA = 10, PositionIdB = 20, ScoreA = scoreA, ScoreB = scoreB, WinnerB = isWinnerB, Done = isDone }]
                    }] }]
                }
            };
            Assert.Equal(place, CJoliService.GetPlace(ranking, 100));
        }

        [Theory]
        [InlineData(1, 0)]
        [InlineData(0, 1)]
        public async Task CreateRanking_Order_Direct(int score1, int score2)
        {
            //Arrange
            var tourney = CreateTourney();
            var user = CreateUser();
            _service.ClearCache(tourney.Uid, user, _context);

            var team1 = Team("team1", tourney);
            var team2 = Team("team2", tourney);
            var team3 = CreateTeam("team3", tourney);
            CreateMatch(tourney, team1, team3, match =>
            {
                match.ScoreA = 1;
                match.Done = true;
            });
            CreateMatch(tourney, team2, team3, match =>
            {
                match.ScoreA = 1;
                match.Done = true;
            });
            CreateMatch(tourney, team1, team2, match =>
            {
                match.ScoreA = score1;
                match.ScoreB = score2;
                match.Done = true;
            });
            CreateMatch(tourney, score1 > score2 ? team2 : team1, team3, match =>
            {
                match.Done = true;
            });

            //Act
            var ct = new CancellationToken();
            var ranking = await _service.CreateRanking(tourney.Uid, user.Login, false, _context, ct);
            var result = string.Join(' ', ranking.Scores!.ScoreSquads.First().Scores.Select((s, i) => $"{i}:{s.TeamId}:{s.Total}"));
            //Assert
            Assert.Same(tourney.Uid, ranking.Tourney!.Uid);
            Assert.NotNull(ranking.Scores);
            Assert.NotNull(ranking.Scores.ScoreTourney);
            var first = score1 > score2 ? 1 : 2;
            var second = score1 > score2 ? 2 : 1;
            Assert.Equal($"0:{first}:6 1:{second}:6 2:3:4", result);
        }

        [Theory]
        [InlineData(2, 1, 0, 0)]
        [InlineData(1, 2, 0, 0)]
        [InlineData(2, 1, 1, 0)]
        public async Task CreateRanking_Order_Goal(int score1, int score2, int score3_1, int score3_2)
        {
            //Arrange
            var tourney = CreateTourney();
            var user = CreateUser();
            _service.ClearCache(tourney.Uid, user, _context);

            var team1 = Team("team1", tourney);
            var team2 = Team("team2", tourney);
            var team3 = CreateTeam("team3", tourney);
            CreateMatch(tourney, team1, team3, match =>
            {
                match.ScoreA = score1;
                match.ScoreB = score3_1;
                match.Done = true;
            });
            CreateMatch(tourney, team2, team3, match =>
            {
                match.ScoreA = score2;
                match.ScoreB = score3_2;
                match.Done = true;
            });
            CreateMatch(tourney, team1, team2, match =>
            {
                match.ScoreA = 0;
                match.ScoreB = 0;
                match.Done = true;
            });

            //Act
            var ct = new CancellationToken();
            var ranking = await _service.CreateRanking(tourney.Uid, user.Login, false, _context, ct);
            var result = string.Join(' ', ranking.Scores!.ScoreSquads.First().Scores.Select((s, i) => $"{i}:{s.TeamId}:{s.Total}"));
            //Assert
            Assert.Same(tourney.Uid, ranking.Tourney!.Uid);
            Assert.NotNull(ranking.Scores);
            Assert.NotNull(ranking.Scores.ScoreTourney);
            var first = score1 > score2 ? 1 : 2;
            var second = score1 > score2 ? 2 : 1;
            Assert.Equal($"0:{first}:5 1:{second}:5 2:3:2", result);
        }


        [Fact]
        public async Task CreateRanking_ComparesWithAllTheTeams()
        {
            //Arrange
            var tourney = CreateTourney();
            var team1 = Team("team1", tourney);
            var team2 = Team("team2", tourney);
            var team3 = CreateTeam("team3", tourney);
            // the winner is the second team
            CreateMatch(tourney, team1, team2, match => { match.ScoreA = 1; match.ScoreB = 4; match.Done = true; });
            CreateMatch(tourney, team1, team2, match => { match.ScoreA = 2; match.ScoreB = 2; match.Done = true; });

            //Act
            await _service.CreateRanking(tourney.Uid, null, false, _context, new CancellationToken());
            _service.ClearCache(tourney.Uid, CreateUser(), _context);
            // the results of the matches are saved by the first one
            var scores = (await _service.CreateRanking(tourney.Uid, null, false, _context, new CancellationToken())).Scores!;

            //Assert
            Assert.All([scores.ScoreTourney!, scores.ScoreSeason!, scores.ScoreAllTime!], total =>
            {
                Assert.Equal((4, 1, 2, 1), (total.Game, total.Win, total.Neutral, total.Loss));
                Assert.Equal((9, 9, 0), (total.GoalFor, total.GoalAgainst, total.GoalDiff));
            });
            Assert.Equal(0, scores.ScoreTeams[team2.Id].Ranks["win"].Rank);
            Assert.Equal(1, scores.ScoreTeams[team1.Id].Ranks["win"].Rank);
            // no match played
            Assert.Empty(scores.ScoreTeams[team3.Id].Ranks);
        }

        [Fact]
        public async Task AfftectationTeams_Ok()
        {
            //Arrange
            var tourney = CreateTourney();
            var team1 = Team("team1", tourney);
            var team2 = Team("team2", tourney);

            //Act
            var dto = await _service.CreateRanking(tourney.Uid, null, false, _context, new CancellationToken());
            var match = dto.Tourney!.Phases.First().Squads.First().Matches.First();
            //Assert
            Assert.Equal(team1.Id, match.TeamIdA);
            Assert.Equal(team2.Id, match.TeamIdB);
        }

        [Fact]
        public async Task AfftectationTeams_ParentPosition()
        {
            //Arrange
            var tourney = CreateTourney();
            var team1 = Team("team1", tourney);
            var team2 = Team("team2", tourney);
            CreateMatch(tourney, team1, team2, match =>
            {
                match.ScoreA = 1;
                match.Done = true;
            });


            //Act
            var dto = await _service.CreateRanking(tourney.Uid, null, false, _context, new CancellationToken());
            //Assert
            var positions = dto.Tourney!.Phases.SelectMany(p => p.Squads).SelectMany(s => s.Positions);
            var position1 = positions.Single(p => p.Name == "position2-1");
            var position2 = positions.Single(p => p.Name == "position2-2");
            Assert.Equal(team1.Id, position1.TeamId);
            Assert.Equal(team2.Id, position2.TeamId);

        }


        [Fact]
        public async Task CalculateScoreTeams_Ok()
        {
            //Arrange
            var tourney = CreateTourney();
            var team1 = Team("team1", tourney);
            var team2 = Team("team2", tourney);

            //Act
            var dto = await _service.CreateRanking(tourney.Uid, null, false, _context, new CancellationToken());
            //Assert
            Assert.True(dto.Scores!.ScoreTeams.ContainsKey(team1.Id));
            Assert.True(dto.Scores.ScoreTeams.ContainsKey(team2.Id));
        }

        [Fact]
        public async Task SetConfig()
        {
            //Arrange
            var tourney = CreateTourney();

            //Act
            var dto = await _service.CreateRanking(tourney.Uid, null, false, _context, new CancellationToken());
            //Assert
            Assert.NotNull(dto.Tourney!.Config);
        }

        [Fact]
        public void UpdateScore()
        {
            //Arrange
            var tourney = CreateTourney();
            var match = Match(tourney);
            match.ScoreA = 1;
            var scoreA = new Score();
            var scoreB = new Score();
            //Act
            _service.UpdateScore(scoreA, scoreB, match, match, new ScoobyRule(_service));
            //Assert
            Assert.Equal(1, scoreA.Game);
            Assert.Equal(1, scoreA.Win);
            Assert.Equal(0, scoreA.Neutral);
            Assert.Equal(0, scoreA.Loss);
            Assert.Equal(1, scoreA.GoalFor);
            Assert.Equal(0, scoreA.GoalAgainst);
            Assert.Equal(1, scoreA.ShutOut);
            Assert.Equal(1, scoreA.GoalDiff);

            Assert.Equal(1, scoreB.Game);
            Assert.Equal(0, scoreB.Win);
            Assert.Equal(0, scoreB.Neutral);
            Assert.Equal(1, scoreB.Loss);
            Assert.Equal(0, scoreB.GoalFor);
            Assert.Equal(1, scoreB.GoalAgainst);
            Assert.Equal(0, scoreB.ShutOut);
            Assert.Equal(-1, scoreB.GoalDiff);

        }

        [Fact]
        public async Task SaveMatch()
        {
            //Arrange
            var user = CreateUser();
            var tourney = CreateTourney();
            _service.ClearCache(tourney.Uid, user, _context);

            var match = Match(tourney);
            var dto = match.ToDto();
            dto.ScoreA = 1;
            dto.ScoreB = 0;

            Assert.False(match.Done);
            Assert.Equal(0, match.ScoreA);
            Assert.Equal(0, match.ScoreB);
            //Act
            await _service.SaveMatch(dto, user.Login, tourney.Uid, _context, new CancellationToken());
            //Assert
            Assert.True(match.Done);
            Assert.Equal(1, match.ScoreA);
            Assert.Equal(0, match.ScoreB);
        }

        [Fact]
        public async Task SaveMatch_NotFound()
        {
            //Arrange
            var user = CreateUser();
            var tourney = CreateTourney();
            //Act            
            //Assert
            await Assert.ThrowsAsync<NotFoundException>(async () => await _service.SaveMatch(new MatchDto(), user.Login, tourney.Uid, _context, new CancellationToken()));
        }

        [Theory]
        [InlineData("ADMIN")]
        [InlineData("USER")]
        public async Task SaveMatch_Forfeit(string role)
        {
            //Arrange
            var user = CreateUser(role);
            var tourney = CreateTourney();
            var match = Match(tourney);
            var dto = match.ToDto();
            dto.ForfeitB = true;

            //Act
            await _service.SaveMatch(dto, user.Login, tourney.Uid, _context, new CancellationToken());
            //Assert
            if (role == "ADMIN")
            {
                Assert.True(match.Done);
                Assert.True(match.ForfeitB);
            }
            else
            {
                Assert.False(match.Done);
                Assert.False(match.ForfeitB);
                Assert.True(match.UserMatches.First().ForfeitB);
            }
        }


        [Fact]
        public async Task SaveMatch_User_Admin()
        {
            //Arrange
            var user = CreateUser("User");
            var tourney = CreateTourney();
            var match = Match(tourney);
            var dto = match.ToDto();
            dto.ScoreA = 1;
            dto.ScoreB = 0;

            var ct = new CancellationToken();
            await _service.SaveMatch(dto, user.Login, tourney.Uid, _context, ct);
            Assert.False(match.Done);
            Assert.Equal(1, match.UserMatches.First().ScoreA);
            Assert.Equal(0, match.UserMatches.First().ScoreB);

            user = CreateUser("ADMIN");

            //Act
            await _service.SaveMatch(dto, user.Login, tourney.Uid, _context, ct);
            //Assert
            Assert.True(match.Done);
            Assert.Equal(1, match.ScoreA);
            Assert.Equal(0, match.ScoreB);
        }


        [Theory]
        [InlineData(-1, false)]
        [InlineData(1, true)] // done before its time
        public async Task SaveMatch_ForecastTooLate(int minutes, bool done)
        {
            //Arrange
            var user = CreateUser("USER");
            var tourney = CreateTourney();
            var match = Match(tourney);
            (match.Time, match.Done) = (DateExtension.FrenchNow.AddMinutes(minutes), done);
            _context.SaveChanges();
            //Act & Assert
            await Assert.ThrowsAsync<AlreadyException>(() => _service.SaveMatch(match.ToDto(), user.Login, tourney.Uid, _context, CancellationToken.None));
            Assert.Empty(match.UserMatches);
        }

        [Fact]
        public async Task ListMatchForecasts()
        {
            //Arrange
            var ct = CancellationToken.None;
            var tourney = CreateTourney();
            var match = Match(tourney);
            _context.UserMatch.AddRange(
                new UserMatch() { Match = match, User = CreateUser("A"), ScoreA = 1, BetScore = 5 },
                new UserMatch() { Match = match, User = CreateUser("B"), ScoreA = 2, BetScore = 10 },
                new UserMatch() { Match = match, ScoreA = 3 }); // the robot
            _context.SaveChanges();
            //Act & Assert
            // still secret
            Assert.Empty(await _service.ListMatchForecasts(tourney.Uid, match.Id, _context, ct));
            match.Time = DateExtension.FrenchNow.AddMinutes(-1);
            _context.SaveChanges();
            var forecasts = await _service.ListMatchForecasts(tourney.Uid, match.Id, _context, ct);
            Assert.Equal([("login-B", 2, 10), ("login-A", 1, 5)], forecasts.Select(f => (f.Login, f.ScoreA, f.BetScore)));
            await Assert.ThrowsAsync<NotFoundException>(() => _service.ListMatchForecasts("other", match.Id, _context, ct));
        }

        [Fact]
        public async Task ForecastRankings()
        {
            //Arrange
            var ct = CancellationToken.None;
            var tourney = CreateTourney();
            var match = Match(tourney);
            var match2 = CreateMatch(tourney, Team("team1", tourney), Team("team2", tourney));
            (match.Done, match2.Done) = (true, true);
            var play = async (string name, string team, params (int Score, bool Perfect)[] bets) =>
            {
                var user = CreateUser(name);
                await _service.SaveUserConfig(tourney.Uid, user.Login, new UserConfigDto() { FavoriteTeamId = Team(team, tourney).Id }, _context, ct);
                foreach (var (bet, m) in bets.Zip([match, match2]))
                {
                    _context.UserMatch.Add(new UserMatch() { Match = m, User = user, BetScore = bet.Score, BetPerfect = bet.Perfect });
                }
                return user;
            };
            await play("A", "team1", (9, false));
            var second = await play("B", "team1", (5, false), (5, false));
            var first = await play("C", "team1", (10, true));
            await play("D", "team1", (0, false));
            await play("E", "team2", (6, false));
            _context.SaveChanges();
            //Act
            var bet = (await _service.CreateRanking(tourney.Uid, null, null, _context, ct)).Scores!.Bet!;
            //Assert
            // same points: the exact scores decide
            Assert.Equal([first.Id, second.Id], bet.Scores.Where(s => s.UserId > 0).Take(2).Select(s => s.UserId));
            // the fourth player of the team does not count
            Assert.Equal([(9.7, 4), (6, 1)], bet.Teams.Select(t => (t.Score, t.Players)));
        }

        [Theory]
        [InlineData("ADMIN")]
        [InlineData("PLAYER")]
        public async Task SaveForecast(string role)
        {
            //Arrange
            var user = CreateUser(role);
            var tourney = CreateTourney();
            var match = Match(tourney);
            var ct = CancellationToken.None;
            var dto = new ForecastDto() { MatchId = match.Id, ScoreA = 3, ScoreB = 2 };
            //Act
            await _service.SaveForecast(tourney.Uid, user.Login, dto, _context, ct);
            dto.ScoreB = 1;
            await _service.SaveForecast(tourney.Uid, user.Login, dto, _context, ct);
            //Assert
            Assert.False(match.Done); // never the real score, even for an admin
            var forecast = Assert.Single(await _service.ListForecasts(tourney.Uid, user.Login, _context, ct));
            Assert.Equal((match.Id, 3, 1), (forecast.MatchId, forecast.ScoreA, forecast.ScoreB));
            Assert.Empty(await _service.ListForecasts(tourney.Uid, "other", _context, ct));

            await Assert.ThrowsAsync<NotFoundException>(() => _service.SaveForecast("other", user.Login, dto, _context, ct));
            match.Time = DateExtension.FrenchNow.AddMinutes(-1);
            _context.SaveChanges();
            await Assert.ThrowsAsync<AlreadyException>(() => _service.SaveForecast(tourney.Uid, user.Login, dto, _context, ct));
        }

        [Fact]
        public async Task RemoveForecast()
        {
            //Arrange
            var (user, other) = (CreateUser("USER"), CreateUser("OTHER"));
            var tourney = CreateTourney();
            var match = Match(tourney);
            var ct = CancellationToken.None;
            var dto = new ForecastDto() { MatchId = match.Id, ScoreA = 3 };
            await _service.SaveForecast(tourney.Uid, user.Login, dto, _context, ct);
            await _service.SaveForecast(tourney.Uid, other.Login, dto, _context, ct);
            //Act
            await _service.RemoveForecast(tourney.Uid, user.Login, match.Id, _context, ct);
            //Assert
            Assert.Empty(await _service.ListForecasts(tourney.Uid, user.Login, _context, ct));
            Assert.Single(await _service.ListForecasts(tourney.Uid, other.Login, _context, ct));

            await Assert.ThrowsAsync<NotFoundException>(() => _service.RemoveForecast("other", other.Login, match.Id, _context, ct));
            match.Time = DateExtension.FrenchNow.AddMinutes(-1);
            _context.SaveChanges();
            await Assert.ThrowsAsync<AlreadyException>(() => _service.RemoveForecast(tourney.Uid, other.Login, match.Id, _context, ct));
            Assert.Single(await _service.ListForecasts(tourney.Uid, other.Login, _context, ct));
        }

        [Fact]
        public async Task Forecast_OnlyChangesTheSimulation()
        {
            //Arrange
            var user = CreateUser("PLAYER");
            var tourney = CreateTourney();
            var match = Match(tourney);
            var ct = CancellationToken.None;
            await _service.SaveForecast(tourney.Uid, user.Login, new ForecastDto() { MatchId = match.Id, ScoreA = 3 }, _context, ct);
            var getMatch = async () =>
            {
                _context.ChangeTracker.Clear();
                var ranking = await _service.CreateRanking(tourney.Uid, user.Login, false, _context, ct);
                return ranking.Tourney!.Phases.SelectMany(p => p.Squads).SelectMany(s => s.Matches).Single(m => m.Id == match.Id);
            };
            //Act & Assert
            Assert.Null((await getMatch()).UserMatch);
            await _service.SaveUserConfig(tourney.Uid, user.Login, new UserConfigDto() { UseCustomEstimate = true }, _context, ct);
            Assert.Equal(3, (await getMatch()).UserMatch!.ScoreA);
            // again without the id: still one configuration
            await _service.SaveUserConfig(tourney.Uid, user.Login, new UserConfigDto(), _context, ct);
            Assert.Null((await getMatch()).UserMatch);
        }

        [Fact]
        public async Task UpdateBets_Tournify()
        {
            //Arrange
            var user = CreateUser("USER");
            var tourney = CreateTourney();
            var match = Match(tourney);
            var dto = match.ToDto();
            (dto.ScoreA, dto.ScoreB) = (3, 2);
            await _service.SaveMatch(dto, user.Login, tourney.Uid, _context, CancellationToken.None);
            var forecast = match.UserMatches.Single();
            var update = (int scoreA, int scoreB, Position? winner) =>
            {
                (match.Done, match.ScoreA, match.ScoreB, match.Winner) = (true, scoreA, scoreB, winner);
                _context.SaveChanges();
                _service.UpdateBets(tourney.Uid, [match.Id], _context);
            };
            //Act & Assert
            // before the first match: only the estimates
            _service.UpdateBets(tourney.Uid, [], _context);
            var estimate = match.Estimates.Single(e => e.User == null);
            Assert.Single(match.UserMatches);

            update(3, 2, null);
            Assert.Equal((10, true), (forecast.BetScore, forecast.BetPerfect));
            var robot = match.UserMatches.Single(u => u.User == null);
            Assert.Equal((estimate.ScoreA, estimate.ScoreB), (robot.ScoreA, robot.ScoreB));

            // corrected by Tournify
            update(4, 2, null);
            Assert.Equal((6, false, true), (forecast.BetScore, forecast.BetPerfect, forecast.BetWinner));
            Assert.Equal(2, match.UserMatches.Count);

            // won in the shootout
            update(2, 2, match.PositionA);
            Assert.Equal((10, true), (forecast.BetScore, forecast.BetPerfect));
            update(2, 2, match.PositionB);
            Assert.Equal((0, false), (forecast.BetScore, forecast.BetWinner));
        }

        [Fact]
        public async Task ClearMatch()
        {
            //Arrange
            var user = CreateUser();
            var tourney = CreateTourney();
            var match = Match(tourney);
            var dto = match.ToDto();
            dto.ScoreA = 1;
            dto.ScoreB = 0;

            var ct = new CancellationToken();
            await _service.SaveMatch(dto, user.Login, tourney.Uid, _context, ct);
            //Act
            await _service.ClearMatch(dto, user.Login, tourney.Uid, _context, ct);
            //Assert
            Assert.False(match.Done);
            Assert.Equal(0, match.ScoreA);
            Assert.Equal(0, match.ScoreB);

        }

        [Theory]
        [InlineData(false)]
        [InlineData(true)]
        public async Task ClearMatch_Sheet(bool withSheet)
        {
            //Arrange
            var user = CreateUser();
            var tourney = CreateTourney();
            var match = Match(tourney);
            match.PenaltyA = 1; // by hand
            var ct = new CancellationToken();
            foreach (var type in new[] { MatchEventType.Goal, MatchEventType.Penalty })
            {
                await _service.SaveMatchEvent(tourney.Uid, match.Id, new MatchEventDto() { Type = type, Team = "A" }, _context, ct);
            }
            await _service.SaveMatch(match.ToDto(), user.Login, tourney.Uid, _context, ct);
            //Act
            await _service.ClearMatch(match.ToDto(), user.Login, tourney.Uid, _context, ct, withSheet: withSheet);
            //Assert
            Assert.False(match.Done);
            Assert.Equal(withSheet ? 0 : 2, _context.Match.Where(m => m.Id == match.Id).SelectMany(m => m.MatchEvents).Count());
            Assert.Equal(withSheet ? 1 : 2, match.PenaltyA);
        }

        [Fact]
        public async Task ClearMatch_SheetOfALiveMatch()
        {
            //Arrange
            var user = CreateUser();
            var tourney = CreateTourney();
            var match = Match(tourney);
            var ct = new CancellationToken();
            var proposal = new ScoreEntry() { Match = match, Source = ScoreEntrySource.TeamA, ScoreA = 1 };
            match.ScoreEntries.Add(proposal);
            await _service.SaveMatchEvent(tourney.Uid, match.Id, new MatchEventDto() { Type = MatchEventType.Start }, _context, ct);
            await _service.SaveMatchEvent(tourney.Uid, match.Id, new MatchEventDto() { Type = MatchEventType.Penalty, Team = "B" }, _context, ct);
            //Act
            await _service.ClearMatch(match.ToDto(), user.Login, tourney.Uid, _context, ct, withSheet: true);
            //Assert
            Assert.False(match.Done);
            Assert.Empty(_context.Match.Where(m => m.Id == match.Id).SelectMany(m => m.MatchEvents));
            Assert.Equal(0, match.PenaltyB);
            Assert.False(proposal.IsCancelled);
        }

        [Fact]
        public async Task ClearMatch_NotFound()
        {
            //Arrange
            var user = CreateUser();
            var tourney = CreateTourney();

            //Act
            //Assert
            await Assert.ThrowsAsync<NotFoundException>(async () => await _service.ClearMatch(new MatchDto(), user.Login, tourney.Uid, _context, new CancellationToken()));

        }

        [Fact]
        public async Task ClearMatch_User()
        {
            //Arrange
            var user = CreateUser("USER");
            var tourney = CreateTourney();
            var match = Match(tourney);
            var dto = match.ToDto();
            dto.ScoreA = 1;
            dto.ScoreB = 0;

            var ct = new CancellationToken();
            await _service.SaveMatch(dto, user.Login, tourney.Uid, _context, ct);
            Assert.False(match.Done);
            Assert.Equal(1, match.UserMatches.First().ScoreA);
            Assert.Equal(0, match.UserMatches.First().ScoreB);
            //Act
            await _service.ClearMatch(dto, user.Login, tourney.Uid, _context, ct);
            //Assert
            Assert.Empty(match.UserMatches);

        }



        [Fact]
        public async Task MatchEvent_SaveUpdateRemove()
        {
            //Arrange
            var tourney = CreateTourney();
            var match = Match(tourney);
            var ct = new CancellationToken();
            var dto = new MatchEventDto() { Type = MatchEventType.Goal, Team = "A", Minute = 12, Player = 9 };
            //Act
            await _service.SaveMatchEvent(tourney.Uid, match.Id, dto, _context, ct);
            //Assert
            var matchEvent = Assert.Single(match.MatchEvents);
            Assert.Equal(9, matchEvent.Player);
            Assert.False(match.Done);
            Assert.Equal(0, match.ScoreA);

            dto.Id = matchEvent.Id;
            dto.Assist1 = 7;
            await _service.SaveMatchEvent(tourney.Uid, match.Id, dto, _context, ct);
            Assert.Equal(7, Assert.Single(match.MatchEvents).Assist1);

            var ranking = await _service.CreateRanking(tourney.Uid, null, false, _context, ct);
            var matchDto = ranking.Tourney!.Phases.SelectMany(p => p.Squads).SelectMany(s => s.Matches!).Single(m => m.Id == match.Id);
            Assert.Equal(12, Assert.Single(matchDto.MatchEvents).Minute);

            await _service.RemoveMatchEvent(tourney.Uid, match.Id, dto.Id, _context, ct);
            Assert.Empty(match.MatchEvents);
        }

        [Fact]
        public async Task MatchEvent_PenaltyCounted()
        {
            //Arrange
            var user = CreateUser();
            var tourney = CreateTourney();
            var match = Match(tourney);
            match.PenaltyA = 1; // by hand
            var ct = new CancellationToken();
            var dto = new MatchEventDto() { Type = MatchEventType.Penalty, Team = "A", Player = 9 };
            //Act & Assert
            await _service.SaveMatchEvent(tourney.Uid, match.Id, dto, _context, ct);
            await _service.SaveMatchEvent(tourney.Uid, match.Id, new MatchEventDto() { Type = MatchEventType.Goal, Team = "A" }, _context, ct);
            Assert.Equal((2, 0), (match.PenaltyA, match.PenaltyB));

            dto.Id = match.MatchEvents.Single(e => e.Type == MatchEventType.Penalty).Id;
            dto.Player = 7;
            await _service.SaveMatchEvent(tourney.Uid, match.Id, dto, _context, ct);
            Assert.Equal((2, 0), (match.PenaltyA, match.PenaltyB));
            dto.Team = "B";
            await _service.SaveMatchEvent(tourney.Uid, match.Id, dto, _context, ct);
            Assert.Equal((1, 1), (match.PenaltyA, match.PenaltyB));

            await _service.RemoveMatchEvent(tourney.Uid, match.Id, dto.Id, _context, ct);
            Assert.Equal((1, 0), (match.PenaltyA, match.PenaltyB));

            dto.Id = 0;
            await _service.SaveMatchEvent(tourney.Uid, match.Id, dto, _context, ct);
            await _service.SaveMatch(match.ToDto(), user.Login, tourney.Uid, _context, ct);
            var ranking = await _service.CreateRanking(tourney.Uid, null, false, _context, ct);
            var scores = ranking.Scores.ScoreSquads.SelectMany(s => s.Scores);
            Assert.Equal(1, scores.Single(s => s.PositionId == match.PositionB.Id).Penalty);
        }

        [Fact]
        public async Task MatchEvent_StartAndRefused()
        {
            //Arrange
            var user = CreateUser();
            var tourney = CreateTourney();
            var match = Match(tourney);
            var ct = new CancellationToken();
            var dto = new MatchEventDto() { Type = MatchEventType.Goal, Team = "A" };
            //Act
            //Assert
            await _service.SaveMatchEvent(tourney.Uid, match.Id, new MatchEventDto() { Type = MatchEventType.Start }, _context, ct);
            Assert.Equal(MatchEventType.Start, Assert.Single(match.MatchEvents).Type);
            await Assert.ThrowsAsync<IllegalArgumentException>(() => _service.SaveMatchEvent(tourney.Uid, match.Id, new MatchEventDto(), _context, ct));
            // the rights are given by tourney: the match of another one is not found
            await Assert.ThrowsAsync<NotFoundException>(() => _service.SaveMatchEvent("other", match.Id, dto, _context, ct));
            await _service.SaveMatch(match.ToDto(), user.Login, tourney.Uid, _context, ct);
            await Assert.ThrowsAsync<AlreadyException>(() => _service.SaveMatchEvent(tourney.Uid, match.Id, dto, _context, ct));
        }

        [Fact]
        public async Task SaveMatchEvent_TournifyMatchDone()
        {
            //Arrange
            var tourney = CreateTourney();
            tourney.Tournify = "tournify";
            var match = Match(tourney);
            (match.Time, match.Done, match.ScoreA) = (DateExtension.FrenchNow, true, 3);
            _context.SaveChanges();
            var ct = new CancellationToken();
            //Act
            await _service.SaveMatchEvent(tourney.Uid, match.Id, new MatchEventDto() { Type = MatchEventType.Goal, Team = "A" }, _context, ct);
            //Assert
            Assert.Equal(3, match.ScoreA);
            Assert.Empty(_push.Invocations);
            await _service.RemoveMatchEvent(tourney.Uid, match.Id, Assert.Single(match.MatchEvents).Id, _context, ct);
            Assert.Empty(match.MatchEvents);
        }

        [Fact]
        public async Task Match_NextPhase_NotifiesTheTeamsOfTheRanking()
        {
            //Arrange
            var user = CreateUser();
            var tourney = CreateTourney();
            var match = Match(tourney);
            var dto = match.ToDto();
            (dto.ScoreA, dto.ScoreB) = (0, 2);
            var ct = new CancellationToken();
            await _service.SaveMatch(dto, user.Login, tourney.Uid, _context, ct);
            var next = Match(tourney, "squad2");
            next.Time = DateExtension.FrenchNow;
            _context.SaveChanges();
            _push.Invocations.Clear();
            //Act
            await _service.SaveMatchEvent(tourney.Uid, next.Id, new MatchEventDto() { Type = MatchEventType.Start }, _context, ct);
            //Assert
            Assert.Equal("team2 - team1", Assert.Single(_push.Invocations).Arguments[2]);
        }

        [Fact]
        public void Tournify_StartsWithTheFirstMatchOfTheDay()
        {
            var match = (int day, int hour) => new cjoli.Server.Models.Match() { PositionA = null!, PositionB = null!, Time = new DateTime(2027, 1, day, hour, 0, 0) };
            var date = new DateTime(2027, 1, 2, 12, 56, 0);
            Assert.Equal(new DateTime(2027, 1, 2, 8, 0, 0), SynchroService.GetStartTime(date, [match(2, 9), match(2, 8), match(3, 7)]));
            // the day moved in Tournify, the matches are not updated yet
            Assert.Equal(date, SynchroService.GetStartTime(date, [match(3, 7)]));
        }

        [Fact]
        public async Task Match_NotifiesStartAndEnd()
        {
            //Arrange
            var user = CreateUser();
            var tourney = CreateTourney();
            var match = Match(tourney);
            match.Time = DateExtension.FrenchNow;
            match.Location = "Piste 1";
            match.PositionA.Team!.TeamDatas.Add(new TeamData() { Team = match.PositionA.Team, Tourney = tourney, Name = "Bleu" });
            _context.SaveChanges();
            var ct = new CancellationToken();
            var sent = () => _push.Invocations.Where(i => (string)i.Arguments[7] == PushService.TEAM_TOPIC).Select(i => $"{i.Arguments[2]} | {i.Arguments[3]}");
            var save = (MatchEventType type) => _service.SaveMatchEvent(tourney.Uid, match.Id, new MatchEventDto() { Type = type, Team = "A" }, _context, ct);
            //Act & Assert
            await save(MatchEventType.Note);
            Assert.Empty(sent());
            await save(MatchEventType.Goal);
            await save(MatchEventType.Goal);
            Assert.Equal(["team1 Bleu - team2 | Le match commence · Piste 1"], sent());
            Assert.Equal(new[] { match.PositionA.Team.Id, match.PositionB.Team!.Id }, _push.Invocations[0].Arguments[0]);
            Assert.EndsWith($"/match/{match.Id}", (string)_push.Invocations[0].Arguments[4]);

            var dto = match.ToDto();
            (dto.ScoreA, dto.ScoreB) = (2, 1);
            await _service.SaveMatch(dto, user.Login, tourney.Uid, _context, ct);
            await _service.SaveMatch(dto, user.Login, tourney.Uid, _context, ct);
            Assert.Equal("team1 Bleu 2 - 1 team2 | Match terminé", sent().Last());
            Assert.Equal(2, sent().Count());
        }

        [Fact]
        public async Task Goal_RingsWhenTheLeaderChanges()
        {
            var tourney = CreateTourney();
            var match = Match(tourney);
            match.Time = DateExtension.FrenchNow;
            _context.SaveChanges();
            var (teamA, teamB) = (match.PositionA.Team!.Id, match.PositionB.Team!.Id);
            var ct = CancellationToken.None;
            var save = (string? team, int minute, MatchEventType type) => _service.SaveMatchEvent(tourney.Uid, match.Id, new MatchEventDto() { Type = type, Team = team, Minute = minute, Player = 7 }, _context, ct);
            // the followers of the scorer, then the others
            var goals = () =>
            {
                var sent = _push.Invocations.Select(i => $"{i.Arguments[2]} | {i.Arguments[3]} | {i.Arguments[6]}").ToList();
                _push.Invocations.Clear();
                return sent;
            };
            await save(null, 0, MatchEventType.Start);
            goals();

            await save("A", 3, MatchEventType.Goal);
            Assert.Equal(new[] { teamA }, _push.Invocations[0].Arguments[0]);
            Assert.Equal(new[] { teamB }, _push.Invocations[1].Arguments[0]);
            Assert.Equal(teamA, _push.Invocations[1].Arguments[8]);
            Assert.All(_push.Invocations, i => Assert.Equal(PushService.GOALS_TOPIC, i.Arguments[7]));
            Assert.Equal(["But ! · team1 1 - 0 team2 | #7 · 3' | goals", "team1 1 - 0 team2 | But de l'adversaire · 3' | goals"], goals());
            await save("A", 4, MatchEventType.Goal);
            Assert.All(goals(), text => Assert.EndsWith("goals-quiet", text));
            await save("B", 5, MatchEventType.Goal);
            Assert.All(goals(), text => Assert.EndsWith("goals-quiet", text));
            await save("B", 6, MatchEventType.Goal);
            Assert.Equal("But ! · team1 2 - 2 team2 | #7 · 6' | goals", goals()[0]);
            await save("A", 7, MatchEventType.Penalty);
            Assert.Empty(goals());
            await _service.RemoveMatchEvent(tourney.Uid, match.Id, match.MatchEvents.Last(e => e.Type == MatchEventType.Goal).Id, _context, ct);
            Assert.Equal(["team1 2 - 1 team2 | Score corrigé | goals-quiet"], goals());
        }

        [Fact]
        public async Task Reminder_SentOnceBeforeTheMatch()
        {
            var tourney = CreateTourney();
            var match = Match(tourney);
            // of the previous tests
            _cache.Remove("reminders");
            match.Time = DateExtension.FrenchNow.AddMinutes(30);
            match.Location = "Piste A";
            _context.SaveChanges();
            var ct = CancellationToken.None;
            await _service.SendReminders(_context, ct);
            Assert.Empty(_push.Invocations);
            // moved: the new time counts
            var schedule = await _service.GetSchedule(tourney.Uid, _context, ct);
            match.Time = DateExtension.FrenchNow.AddMinutes(19);
            _context.SaveChanges();
            _service.NotifyMoved(tourney.Uid, schedule, _context);
            _push.Invocations.Clear();
            await _service.SendReminders(_context, ct);
            await _service.SendReminders(_context, ct);
            var sent = Assert.Single(_push.Invocations).Arguments;
            Assert.Equal("Match dans 20 min · Piste A", sent[2]);
            Assert.Equal($"{match.Time:HH:mm} · team1 - team2", sent[3]);
            Assert.Equal("soon20", sent[7]);
        }

        [Fact]
        public async Task Moved_OneMessageByTeam()
        {
            var tourney = CreateTourney();
            tourney.StartTime = DateExtension.FrenchNow.AddDays(-1);
            var (team1, team2) = (tourney.Teams.First(), tourney.Teams.Last());
            var team3 = CreateTeam("team3", tourney);
            // tomorrow: a test close to midnight stays on one day
            var start = Tomorrow.Date.AddHours(10);
            var match = CreateMatch(tourney, team1, team2, m => (m.Time, m.Location) = (start, "A"));
            CreateMatch(tourney, team1, team3, m => (m.Time, m.Location) = (start.AddMinutes(30), "A"));
            var ct = CancellationToken.None;
            var dto = new MoveMatchDto() { Time = start.AddMinutes(20), Location = "A", WithNext = true };
            await _service.MoveMatch(tourney.Uid, match.Id, dto, _context, ct);
            await _service.MoveMatch(tourney.Uid, match.Id, dto, _context, ct);
            string day = $"{start:dd/MM}";
            Assert.Equal([
                $"team1 - team2 | Nouveaux horaires · {day} 10:20 · A ({day} 10:00 · A) | {team1.Id}",
                $"team1 - team2 | Nouvel horaire · {day} 10:20 · A ({day} 10:00 · A) | {team2.Id}",
                $"team1 - team3 | Nouvel horaire · {day} 10:50 · A ({day} 10:30 · A) | {team3.Id}",
            ], _push.Invocations.Select(i => $"{i.Arguments[2]} | {i.Arguments[3]} | {string.Join(",", (int[])i.Arguments[0])}"));
            // the organizer still prepares the tourney
            _push.Invocations.Clear();
            tourney.StartTime = start;
            _context.SaveChanges();
            await _service.MoveMatch(tourney.Uid, match.Id, new MoveMatchDto() { Time = start, Location = "B" }, _context, ct);
            Assert.Empty(_push.Invocations);
        }

        [Fact]
        public async Task Announcement_SentThenRemoved()
        {
            var tourney = CreateTourney();
            var ct = CancellationToken.None;
            await _service.SaveAnnouncement(tourney.Uid, " Remise des prix à 16 h ", _context, ct);
            Assert.Equal("Remise des prix à 16 h", Assert.Single(_push.Invocations).Arguments[3]);
            Assert.Equal("Remise des prix à 16 h", (await _service.CreateRanking(tourney.Uid, null, false, _context, ct)).Tourney!.Announcement);
            await _service.SaveAnnouncement(tourney.Uid, " ", _context, ct);
            Assert.Null(tourney.Announcement);
            Assert.Null(tourney.AnnouncementTime);
            Assert.Single(_push.Invocations);
        }

        [Fact]
        public async Task Event_NotifiesTheResult()
        {
            //Arrange
            var tourney = CreateTourney();
            var match = Match(tourney);
            var (teamA, teamB) = (match.PositionA.Team!, match.PositionB.Team!);
            var friendly = new Event() { Name = "Friend1", EventType = EventType.Friendly, Time = DateExtension.FrenchNow, Positions = [match.PositionA, match.PositionB] };
            var contest = new Event() { Name = "Short Track", EventType = EventType.Competition, Time = DateExtension.FrenchNow };
            tourney.Phases[0].Events.Add(friendly);
            tourney.Phases[0].Events.Add(contest);
            _context.SaveChanges();
            var ct = new CancellationToken();
            var sent = () => _push.Invocations.Select(i => $"{i.Arguments[2]} | {i.Arguments[3]}");
            var save = (Event evt, string datas) => _service.UpdateEvent(tourney.Uid, new EventDto() { Id = evt.Id, Name = evt.Name, EventType = evt.EventType, Datas = datas }, _context, ct);
            //Act & Assert
            // the site saves text, the app numbers
            await save(friendly, """{"scoreA":"3","scoreB":1,"done":true}""");
            await save(friendly, """{"scoreA":"3","scoreB":1,"done":true}""");
            Assert.Equal(["team1 3 - 1 team2 | Match amical terminé"], sent());
            Assert.Equal(new[] { teamA.Id, teamB.Id }, _push.Invocations[0].Arguments[0]);
            await save(friendly, """{"scoreA":0,"scoreB":0,"done":false}""");
            Assert.Single(sent());

            // twice the same team, and nobody third
            await save(contest, $$"""{"first":{{teamB.Id}},"second":{{teamB.Id}},"third":0,"done":true}""");
            Assert.Equal("Short Track | 🥇 team2 🥈 team2", sent().Last());
            Assert.Equal(new[] { teamB.Id }, _push.Invocations[1].Arguments[0]);

            contest.Time = DateExtension.FrenchNow.AddDays(1);
            _context.SaveChanges();
            await save(contest, $$"""{"first":{{teamA.Id}},"done":true}""");
            Assert.Equal(2, sent().Count());
        }

        [Fact]
        public async Task Match_AnotherDayOrForecast_NotNotified()
        {
            //Arrange
            var player = CreateUser("USER");
            var tourney = CreateTourney();
            var match = Match(tourney);
            match.Time = DateExtension.FrenchNow.AddDays(1);
            _context.SaveChanges();
            var ct = new CancellationToken();
            //Act
            await _service.SaveMatchEvent(tourney.Uid, match.Id, new MatchEventDto() { Type = MatchEventType.Start }, _context, ct);
            match.Time = DateExtension.FrenchNow.AddMinutes(1);
            await _service.SaveMatch(match.ToDto(), player.Login, tourney.Uid, _context, ct);
            //Assert
            Assert.Empty(_push.Invocations);
        }

        [Fact]
        public async Task TeamPlayer_SaveAndHistory()
        {
            //Arrange
            var ct = new CancellationToken();
            var tourney = CreateTourney();
            var match = Match(tourney);
            var team = match.PositionA.Team!;
            var roster = async () => (await _service.CreateRanking(tourney.Uid, null, false, _context, ct)).Tourney!.Teams.Single(t => t.Id == team.Id).Roster;
            //Act & Assert
            await _service.SaveTeamPlayer(tourney.Uid, team.Id, new TeamPlayerDto() { Name = " Dupont ", Number = 9 }, _context, ct);
            var dto = Assert.Single(await roster());
            Assert.Equal("Dupont", dto.Name);
            Assert.Null(dto.TourneyNumber);
            await Assert.ThrowsAsync<AlreadyException>(() => _service.SaveTeamPlayer(tourney.Uid, team.Id, new TeamPlayerDto() { Name = "Petit", Number = 9 }, _context, ct));
            await Assert.ThrowsAsync<IllegalArgumentException>(() => _service.SaveTeamPlayer(tourney.Uid, team.Id, new TeamPlayerDto() { Number = 10 }, _context, ct));

            // a new usual number: the tourney where the first one was used keeps it
            await _service.SaveMatchEvent(tourney.Uid, match.Id, new MatchEventDto() { Type = MatchEventType.Goal, Team = "A", Player = 9 }, _context, ct);
            await _service.SaveMatchEvent(tourney.Uid, match.Id, new MatchEventDto() { Type = MatchEventType.Goal, Team = "B", Player = 9 }, _context, ct);
            dto.Number = 12;
            await _service.SaveTeamPlayer(tourney.Uid, team.Id, dto, _context, ct);
            dto = Assert.Single(await roster());
            Assert.Equal(12, dto.Number);
            Assert.Equal(9, dto.TourneyNumber);
            var history = Assert.Single(await _service.ListPlayerHistory(tourney.Uid, team.Id, _context, ct));
            Assert.Equal("A", Assert.Single(history.Events).Team);
            Assert.Equal(9, history.Numbers[dto.Id]);

            // another player can not take the number of the tourney
            await Assert.ThrowsAsync<AlreadyException>(() => _service.SaveTeamPlayer(tourney.Uid, team.Id, new TeamPlayerDto() { Name = "Petit", Number = 10, TourneyNumber = 9 }, _context, ct));
            _context.ChangeTracker.Clear();
            dto.TourneyNumber = null;
            await _service.SaveTeamPlayer(tourney.Uid, team.Id, dto, _context, ct);
            dto = Assert.Single(await roster());
            Assert.Null(dto.TourneyNumber);

            // absent: the number is free for the tourney
            dto.IsAbsent = true;
            await _service.SaveTeamPlayer(tourney.Uid, team.Id, dto, _context, ct);
            Assert.True(Assert.Single(await roster()).IsAbsent);
            Assert.Equal(dto.Id, Assert.Single(Assert.Single(await _service.ListPlayerHistory(tourney.Uid, team.Id, _context, ct)).Absents));
            await _service.SaveTeamPlayer(tourney.Uid, team.Id, new TeamPlayerDto() { Name = "Petit", Number = 10, TourneyNumber = 12 }, _context, ct);
            dto.IsAbsent = false;
            await _service.SaveTeamPlayer(tourney.Uid, team.Id, dto, _context, ct);
            Assert.DoesNotContain(await roster(), p => p.IsAbsent);
        }

        [Fact]
        public async Task TeamPlayer_SeveralTeams()
        {
            //Arrange
            var ct = new CancellationToken();
            var tourney = CreateTourney();
            var match = Match(tourney);
            var (teamA, teamB) = (match.PositionA.Team!, match.PositionB.Team!);
            await _service.SaveTeamPlayer(tourney.Uid, teamA.Id, new TeamPlayerDto() { Name = "Dupont", Number = 9 }, _context, ct);
            var player = Assert.Single(await _service.ListPlayers(_context, ct));
            //Act & Assert
            await _service.SaveTeamPlayer(tourney.Uid, teamB.Id, new TeamPlayerDto() { PlayerId = player.Id, Number = 7 }, _context, ct);
            Assert.Equal(2, Assert.Single(await _service.ListPlayers(_context, ct)).Teams.Count);
            var ids = _context.TeamPlayer.OrderBy(p => p.Id).Select(p => p.Id).ToList();
            await Assert.ThrowsAsync<NotFoundException>(() => _service.RemoveTeamPlayer(tourney.Uid, teamB.Id, ids[0], _context, ct));
            await _service.RemoveTeamPlayer(tourney.Uid, teamA.Id, ids[0], _context, ct);
            Assert.Single(await _service.ListPlayers(_context, ct));
            await _service.RemoveTeamPlayer(tourney.Uid, teamB.Id, ids[1], _context, ct);
            Assert.Empty(await _service.ListPlayers(_context, ct));
        }

        [Fact]
        public async Task SaveUserConfig()
        {
            //Arrange
            var tourney = CreateTourney();
            var user = CreateUser();
            var dto = new UserConfigDto() { UseCustomEstimate = true };
            Assert.Empty(user.UserMatches.ToList());
            //Act
            await _service.SaveUserConfig(tourney.Uid, user.Login, dto, _context, new CancellationToken());
            var config = Assert.Single(user.Configs.Where(c => c.Tourney == tourney));
            Assert.True(config.UseCustomEstimate);
        }

        [Fact]
        public async Task SaveUserConfig_NoTourney()
        {
            //Arrange
            var dto = new UserConfigDto() { UseCustomEstimate = true };
            //Act
            //Assert
            await Assert.ThrowsAsync<NotFoundException>(async () => await _service.SaveUserConfig("", "", dto, _context, new CancellationToken()));
        }

        [Fact]
        public async Task SaveUserConfig_NoUser()
        {
            //Arrange
            var tourney = CreateTourney();
            var dto = new UserConfigDto() { UseCustomEstimate = true };
            //Act
            //Assert
            await Assert.ThrowsAsync<NotFoundException>(async () => await _service.SaveUserConfig(tourney.Uid, "", dto, _context, new CancellationToken()));
        }


        [Fact]
        public async Task ClearSimulations()
        {
            //Arrange
            var tourney = CreateTourney();
            var user = CreateUser();
            var config = new UserConfigDto() { UseCustomEstimate = true };
            var ct = new CancellationToken();
            await _service.SaveUserConfig(tourney.Uid, user.Login, config, _context, ct);

            var match = Match(tourney);
            var dto = match.ToDto();
            dto.ScoreA = 1;
            dto.ScoreB = 0;
            await _service.SaveMatch(dto, user.Login, tourney.Uid, _context, ct);

            var userMatch = Assert.Single(user.UserMatches.Where(u => u.Match == match));

            //Act
            await _service.ClearSimulations([userMatch.Id], user.Login, tourney.Uid, _context, ct);

            //Assert
            Assert.Empty(user.UserMatches);
        }

        [Fact]
        public async Task UpdatePosition()
        {
            //Arrange
            var tourney = CreateTourney();
            var position = tourney.Phases.First().Squads.First().Positions.First();
            var dto = position.ToDto();
            dto.Penalty = 1;
            Assert.Equal(0, position.Penalty);
            //Act
            await _service.UpdatePosition(tourney.Uid, dto, _context, new CancellationToken());
            //Assert
            Assert.Equal(1, position.Penalty);
        }

        [Fact]
        public async Task UpdatePosition_OtherTourney()
        {
            //Arrange
            var tourney = CreateTourney();
            var dto = tourney.Phases.First().Squads.First().Positions.First().ToDto();
            //Act & Assert
            await Assert.ThrowsAsync<InvalidOperationException>(() => _service.UpdatePosition("other", dto, _context, new CancellationToken()));
        }

        [Fact]
        public async Task UpdateTeam()
        {
            //Arrange
            var tourney = CreateTourney();
            var team = tourney.Teams.First();
            var dto = team.ToDto();
            dto.Logo = "logo";
            dto.Youngest = new DateOnly();
            Assert.Null(team.Logo);
            Assert.Null(team.Youngest);
            //Act
            await _service.UpdateTeam(tourney.Uid, dto, _context, new CancellationToken());
            //Assert
            Assert.Equal(dto.Logo, team.Logo);
            Assert.Equal(dto.Youngest, team.Youngest);
            // an empty date removes the previous one
            dto.Youngest = null;
            await _service.UpdateTeam(tourney.Uid, dto, _context, new CancellationToken());
            Assert.Null(team.Youngest);
        }

        [Fact]
        public async Task UpdateTeam_TourneyName()
        {
            //Arrange
            var tourney = CreateTourney();
            var team = tourney.Teams.First();
            var name = team.Name;
            var dto = team.ToDto();
            dto.Datas = new TeamDataDto() { Name = " Blanc " };
            //Act & Assert
            await _service.UpdateTeam(tourney.Uid, dto, _context, new CancellationToken());
            Assert.Equal("Blanc", team.TeamDatas.Single().Name);
            Assert.Equal(name, team.Name);
            dto.Datas = null;
            await _service.UpdateTeam(tourney.Uid, dto, _context, new CancellationToken());
            Assert.Equal("Blanc", team.TeamDatas.Single().Name);
            dto.Datas = new TeamDataDto() { Name = "" };
            await _service.UpdateTeam(tourney.Uid, dto, _context, new CancellationToken());
            Assert.Null(team.TeamDatas.Single().Name);
        }

        [Fact]
        public async Task MoveMatch_WithNext()
        {
            //Arrange
            var tourney = CreateTourney();
            var (team1, team2) = (tourney.Teams.First(), tourney.Teams.Last());
            var start = DateTime.Today.AddDays(1).AddHours(10);
            cjoli.Server.Models.Match Create(int minutes, string? location = "A", bool done = false) => CreateMatch(tourney, team1, team2, m =>
            {
                m.Time = start.AddMinutes(minutes);
                m.Location = location;
                m.Done = done;
            });
            var before = Create(-30);
            var match = Create(0);
            var next = Create(30);
            var kept = new[] { before, Create(30, "B"), Create(30, null), Create(30, done: true), Create(24 * 60) };
            var times = kept.Select(m => m.Time).ToList();
            var dto = new MoveMatchDto() { Time = start.AddMinutes(10), Location = "A", WithNext = true };
            //Act: sent twice, the first answer was lost
            await _service.MoveMatch(tourney.Uid, match.Id, dto, _context, CancellationToken.None);
            await _service.MoveMatch(tourney.Uid, match.Id, dto, _context, CancellationToken.None);
            //Assert
            Assert.Equal(start.AddMinutes(10), match.Time);
            Assert.Equal(start.AddMinutes(40), next.Time);
            Assert.Equal(times, kept.Select(m => m.Time));
            // alone, on another rink
            await _service.MoveMatch(tourney.Uid, match.Id, new MoveMatchDto() { Time = start, Location = "B" }, _context, CancellationToken.None);
            Assert.Equal((start, "B"), (match.Time, match.Location));
            Assert.Equal(start.AddMinutes(40), next.Time);
            // no place: null, or empty from the settings
            kept[2].Location = "";
            var other = Create(0, null);
            var last = Create(60, null);
            _context.SaveChanges();
            await _service.MoveMatch(tourney.Uid, other.Id, dto, _context, CancellationToken.None);
            Assert.Equal((start.AddMinutes(40), start.AddMinutes(70)), (kept[2].Time, last.Time));
            // without time, or already played
            await Assert.ThrowsAsync<IllegalArgumentException>(() => _service.MoveMatch(tourney.Uid, match.Id, new MoveMatchDto(), _context, CancellationToken.None));
            await Assert.ThrowsAsync<NotFoundException>(() => _service.MoveMatch(tourney.Uid, kept[3].Id, dto, _context, CancellationToken.None));
            // the times of Tournify
            tourney.Tournify = "id";
            await Assert.ThrowsAsync<IllegalArgumentException>(() => _service.MoveMatch(tourney.Uid, match.Id, dto, _context, CancellationToken.None));
        }

        [Fact]
        public async Task UpdateTeam_NoTourney()
        {
            //Arrange
            //Act
            //Assert
            await Assert.ThrowsAsync<NotFoundException>(async () => await _service.UpdateTeam("", new TeamDto() { Name = "name" }, _context, new CancellationToken()));
        }

        [Fact]
        public async Task UpdateTeam_NoTeam()
        {
            //Arrange
            var tourney = CreateTourney();
            //Act
            //Assert
            await Assert.ThrowsAsync<NotFoundException>(async () => await _service.UpdateTeam(tourney.Uid, new TeamDto() { Name = "name" }, _context, new CancellationToken()));
        }


    }
}
