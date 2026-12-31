using cjoli.Server.Dtos;
using cjoli.Server.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;

namespace cjoli.Server.Services
{
    public class SettingService
    {
        private readonly IMemoryCache _memoryCache;
        private readonly StorageService _storageService;
        private readonly PushService _pushService;

        public SettingService(IMemoryCache memoryCache, StorageService storageService, PushService pushService)
        {
            _memoryCache = memoryCache;
            _storageService = storageService;
            _pushService = pushService;
        }

        private M Import<M, D>(D dto, CJoliContext context, Func<M?> select, Func<M> create, Action<M> update, List<Action<M>>? children = null)
        {
            M? model = select();
            if (model == null)
            {
                model = create();
            }
            update(model);
            children?.ForEach(child => child(model));
            context.SaveChanges();
            return model;
        }

        private void ClearCache(Tourney tourney)
        {
            _memoryCache.Remove(tourney.Uid);
            _memoryCache.Remove("teamScores");
            _memoryCache.Remove("teams");
            _memoryCache.Remove("tourneys");
            _memoryCache.Remove("reminders");
        }


        public Tourney Import(TourneyDto tourneyDto, CJoliContext context)
        {
            var tourney = Import(
                dto: tourneyDto,
                context: context,
                select: () => context.Tourneys
                    .Include(t => t.Phases).ThenInclude(p => p.Squads).ThenInclude(s => s.Positions).ThenInclude(p => p.ParentPosition)
                    .Include(t => t.Phases).ThenInclude(p => p.Squads).ThenInclude(s => s.Matches)
                    .Include(t => t.Phases).ThenInclude(p => p.Events).ThenInclude(e => e.Positions)
                    .Include(t => t.Teams)
                    .Include(t => t.Ranks)
                    .SingleOrDefault(t => t.Uid == tourneyDto.Uid),
                create: () =>
                {
                    var tourney = new Tourney() { Uid = tourneyDto.Uid ?? Guid.NewGuid().ToString(), Name = "" };
                    context.Tourneys.Add(tourney);
                    return tourney;
                },
                update: (Tourney tourney) =>
                {
                    tourney.Name = tourneyDto.Name ?? tourney.Name;
                    tourney.Season = tourneyDto.Season ?? tourney.Season;
                    tourney.Category = tourneyDto.Category ?? tourney.Category;
                    tourney.StartTime = tourneyDto.StartTime != DateTime.MinValue ? tourneyDto.StartTime : tourney.StartTime;
                    tourney.EndTime = tourneyDto.EndTime != DateTime.MinValue ? tourneyDto.EndTime : tourney.EndTime;
                    // empty: visible at once
                    tourney.DisplayTime = tourneyDto.DisplayTime;
                    tourney.Rule = tourneyDto.Rule ?? tourney.Rule;
                    tourney.WhatsappNumber = tourneyDto.WhatsappNumber ?? tourney.WhatsappNumber;
                    tourney.WhatsappNotif = tourneyDto.WhatsappNotif ?? tourney.WhatsappNotif;
                    tourney.Tournify = tourneyDto.Tournify ?? tourney.Tournify;
                    tourney.MatchDuration = tourneyDto.MatchDuration ?? tourney.MatchDuration;
                    tourney.HostTeamId = tourneyDto.HostTeamId == 0 ? null : tourneyDto.HostTeamId ?? tourney.HostTeamId;

                },
                children: [
                    (tourney) => (tourneyDto.Teams??[]).ForEach(t => ImportTeam(t,tourney,context)),
                    (tourney) => (tourneyDto.Phases??[]).ForEach(p=>ImportPhase(p,tourney,context)),
                    (tourney)=>(tourneyDto.Ranks??[]).ForEach(r=>ImportRank(r,tourney,context))
                ]
            );
            ClearCache(tourney);
            return tourney;
        }

        private Team ImportTeam(TeamDto teamDto, Tourney tourney, CJoliContext context)
        {
            return Import(
                dto: teamDto,
                context: context,
                select: () =>
                {
                    Func<Team, bool> filter = teamDto.Id > 0 ? (t) => t.Id == teamDto.Id : (t) => t.Name == teamDto.Name;
                    return context.Team.SingleOrDefault(filter);
                },
                create: () =>
                {
                    var team = new Team() { Name = "" };
                    context.Add(team);
                    return team;
                },
                update: (team) =>
                {
                    if (!team.Tourneys.Contains(tourney))
                    {
                        team.Tourneys.Add(tourney);
                    }
                    team.Name = teamDto.Name ?? team.Name;
                    team.Logo = teamDto.Logo ?? team.Logo;
                    team.Youngest = teamDto.Youngest ?? team.Youngest;
                    team.ShortName = teamDto.ShortName ?? team.ShortName;
                    team.FullName = teamDto.FullName ?? team.FullName;
                    team.Alias = context.Team.SingleOrDefault(t => t.Name == teamDto.Alias);
                }
            );
        }

        private Phase ImportPhase(PhaseDto phaseDto, Tourney tourney, CJoliContext context)
        {
            return Import(
                dto: phaseDto,
                context: context,
                select: () =>
                {
                    Func<Phase, bool> filter = phaseDto.Id > 0 ? (p) => p.Id == phaseDto.Id : (p) => p.Name == phaseDto.Name;
                    return tourney.Phases.SingleOrDefault(filter);
                },
                create: () =>
                {
                    var phase = new Phase() { Name = "", Tourney = tourney };
                    tourney.Phases.Add(phase);
                    return phase;
                },
                update: (phase) =>
                {
                    phase.Name = phaseDto.Name ?? phase.Name;
                },
                children: [
                    (phase)=>(phaseDto.Squads??[]).ForEach(s=>ImportSquad(s,phase,context)),
                    (phase)=>(phaseDto.Events??[]).ForEach(e=>ImportEvent(e,phase,context)),
                ]

            );
        }

        private Squad ImportSquad(SquadDto squadDto, Phase phase, CJoliContext context)
        {
            return Import(
                dto: squadDto,
                context: context,
                select: () =>
                {
                    Func<Squad, bool> filter = squadDto.Id > 0 ? (p) => p.Id == squadDto.Id : (p) => p.Name == squadDto.Name;
                    return phase.Squads.SingleOrDefault(filter);
                },
                create: () =>
                {
                    var squad = new Squad() { Name = "", Phase = phase };
                    phase.Squads.Add(squad);
                    return squad;
                },
                update: (squad) =>
                {
                    squad.Name = squadDto.Name ?? squad.Name;
                    squad.Type = squadDto.IsBracket ? SquadType.Bracket : SquadType.Ranking;
                    squad.Order = squadDto.Order;
                    squad.BracketSize = squadDto.BracketSize;
                },
                children: [
                    (squad)=>(squadDto.Positions??[]).ForEach(p=>ImportPosition(p,squad,context)),
                    (squad)=>(squadDto.Matches??[]).ForEach(m=>ImportMatch(m,squad,context)),
                ]
            );
        }

        private Position ImportPosition(PositionDto positionDto, Squad squad, CJoliContext context)
        {
            return Import(
                dto: positionDto,
                context: context,
                select: () => squad.Positions.SingleOrDefault(p => p.Value == positionDto.Value),
                create: () =>
                {
                    var position = new Position() { Value = positionDto.Value };
                    squad.Positions.Add(position);
                    return position;
                },
                update: (position) =>
                {
                    Team? team = squad.Phase.Tourney.Teams.SingleOrDefault(t => t.Id == positionDto.TeamId);
                    position.Team = team;
                    position.Name = positionDto.Name ?? position.Name;
                    position.Short = positionDto.Short ?? position.Short;
                    position.MatchType = positionDto.MatchType;
                    position.MatchOrder = positionDto.MatchOrder;
                    position.Winner = positionDto.Winner;
                },
                children: [
                    (position)=>{
                        var parent = positionDto.ParentPosition;
                        if(parent==null) {
                            return;
                        }
                        Squad? squadParent = null;
                        Phase? phaseParent = null;
                        if(parent.SquadId>0) {
                            squadParent = squad.Phase.Tourney.Phases
                                .Single(p => p.Id==parent.PhaseId).Squads
                                .Single(s => s.Id==parent.SquadId);
                        } else {
                            phaseParent = squad.Phase.Tourney.Phases.SingleOrDefault(p=>p.Id==parent.PhaseId);
                        }


                        if (position.ParentPosition == null)
                        {
                            position.ParentPosition = new ParentPosition() { Position = position, Phase=phaseParent, Squad = squadParent, Value = parent.Value };
                        }
                        else
                        {
                            position.ParentPosition.Value = parent.Value;
                            position.ParentPosition.Phase = phaseParent;
                            position.ParentPosition.Squad = squadParent;
                        }
                    }
                ]
            );
        }

        private Match ImportMatch(MatchDto matchDto, Squad squad, CJoliContext context)
        {
            return Import(
                dto: matchDto,
                context: context,
                select: () => squad.Matches.SingleOrDefault(m => m.Id == matchDto.Id),
                create: () =>
                {
                    var positionA = squad.Positions.Single(m => m.Value == matchDto.PositionA);
                    var positionB = squad.Positions.Single(m => m.Value == matchDto.PositionB);
                    var match = new Match() { PositionA = positionA, PositionB = positionB };
                    squad.Matches.Add(match);
                    return match;
                },
                update: match =>
                {
                    // the settings can stay open during the matches: they never replace a score
                    if (match.Id == 0)
                    {
                        match.ScoreA = matchDto.ScoreA;
                        match.ScoreB = matchDto.ScoreB;
                        match.ForfeitA = matchDto.ForfeitA;
                        match.ForfeitB = matchDto.ForfeitB;
                        match.Done = matchDto.Done;
                    }
                    match.Time = matchDto.Time;
                    match.Location = matchDto.Location ?? match.Location;
                    match.Shot = matchDto.Shot;
                    match.Name = matchDto.Name;
                    match.MatchType = matchDto.MatchType;
                    match.MatchOrder = matchDto.MatchOrder;
                }
            );
        }

        private Event ImportEvent(EventDto eventDto, Phase phase, CJoliContext context)
        {
            return Import(
                dto: eventDto,
                context: context,
                select: () => phase.Events.SingleOrDefault(e => e.Id == eventDto.Id),
                create: () =>
                {
                    var e = new Event() { Name = eventDto.Name, EventType = eventDto.EventType };
                    phase.Events.Add(e);
                    return e;
                },
                update: e =>
                {
                    e.Name = eventDto.Name;
                    e.EventType = eventDto.EventType;
                    e.Time = eventDto.Time;
                    var positions = phase.Squads.SelectMany(s => s.Positions.Where(p => eventDto.PositionIds.Contains(p.Id))).ToList();
                    e.Positions = positions;
                    e.Datas = eventDto.Datas ?? e.Datas;
                }
            );
        }


        private Rank ImportRank(RankDto rankDto, Tourney tourney, CJoliContext context)
        {
            return Import(
                dto: rankDto,
                context: context,
                select: () => tourney.Ranks.SingleOrDefault(r => r.Order == rankDto.Order),
                create: () =>
                {
                    Squad squad = tourney.Phases.Single(s => rankDto.PhaseId > 0 ? s.Id == rankDto.PhaseId : s.Name == rankDto.Phase).Squads.Single(s => rankDto.SquadId > 0 ? s.Id == rankDto.SquadId : s.Name == rankDto.Squad);
                    var rank = new Rank() { Tourney = tourney, Squad = squad, Order = rankDto.Order };
                    tourney.Ranks.Add(rank);
                    return rank;
                },
                update: (rank) =>
                {
                    Squad squad = tourney.Phases.Single(s => rankDto.PhaseId > 0 ? s.Id == rankDto.PhaseId : s.Name == rankDto.Phase).Squads.Single(s => rankDto.SquadId > 0 ? s.Id == rankDto.SquadId : s.Name == rankDto.Squad);
                    rank.Squad = squad;
                    rank.Value = rankDto.Value;
                    rank.Name = rankDto.Name ?? rank.Name;
                }
            );
        }
        private Tourney GetTourney(string uid, CJoliContext context)
        {
            return context.Tourneys.
                Include(t => t.Phases).ThenInclude(p => p.Squads).ThenInclude(s => s.Positions)
                .Include(t => t.Phases).ThenInclude(p => p.Squads).ThenInclude(s => s.Matches)
                .Include(t => t.Phases).ThenInclude(p => p.Events)
                .Include(t => t.Teams).ThenInclude(t => t.TeamDatas.Where(d => d.Tourney.Uid == uid))
                .Include(t => t.Ranks.OrderBy(r => r.Order))
                .Single(t => t.Uid == uid);
        }

        public int CountWaitingPhotos(string uid, CJoliContext context) =>
            context.Messages.Count(m => m.Tourney.Uid == uid && m.MessageType == "image" && !m.IsPublished && !m.IsHidden);

        public void UpdateMessage(MessageDto dto, string uid, CJoliContext context)
        {
            Message message = context.Messages.Single(m => m.Id == dto.Id && m.Tourney.Uid == uid);
            SetPublished([message], dto.IsPublished, uid, context);
        }

        public void PublishMessages(int[] ids, string uid, CJoliContext context)
        {
            SetPublished(context.Messages.Where(m => ids.Contains(m.Id) && m.Tourney.Uid == uid).ToList(), true, uid, context);
        }

        // one notification for all the new photos
        private void SetPublished(List<Message> messages, bool isPublished, string uid, CJoliContext context)
        {
            bool isNewPhoto = isPublished && messages.Any(m => !m.IsPublished && !m.IsReported && !m.IsHidden && m.MessageType == "image");
            messages.ForEach(m =>
            {
                m.IsHidden = !isPublished && (m.IsPublished || m.IsHidden);
                m.IsPublished = isPublished;
            });
            context.SaveChanges();
            if (isNewPhoto)
            {
                var tourney = context.Tourneys.Where(t => t.Uid == uid).Select(t => new { t.Name, TeamIds = t.Teams.Select(team => team.Id).ToList() }).Single();
                // not awaited: the admin does not wait for Firebase
                _ = _pushService.Send(tourney.TeamIds, $"photo-{uid}", PushService.PHOTO, tourney.Name, $"{uid}/gallery", CancellationToken.None, PushService.PHOTOS);
            }
        }

        public Tourney ReplaceTeam(string uid, int teamId, int newTeamId, CJoliContext context)
        {
            Tourney tourney = GetTourney(uid, context);
            Team team = tourney.Teams.Single(t => t.Id == teamId);
            Team newTeam = context.Team.Single(t => t.Id == newTeamId);
            newTeam.TeamDatas.Add(team.TeamDatas.First());
            tourney.Teams.Add(newTeam);

            tourney.Phases.SelectMany(p => p.Squads).SelectMany(s => s.Positions).Where(p => p.Team == team).ToList().ForEach(p => p.Team = newTeam);
            // the team is deleted, its players are kept
            context.TeamPlayer.Where(p => p.Team.Id == teamId).ToList().ForEach(p => p.Team = newTeam);
            context.Tourneys.Where(t => t.HostTeamId == teamId).ToList().ForEach(t => t.HostTeamId = newTeamId);
            tourney.Teams.Remove(team);
            context.Team.Remove(team);

            //tourney.Phases.SelectMany(p => p.Squads).SelectMany(s => s.Positions).Where(p => p.Team == team).ToList().ForEach(p => p.Team = null);

            context.SaveChanges();
            ClearCache(tourney);

            return tourney;
        }


        public void DeleteMessage(int msgId, string uid, CJoliContext context)
        {
            Message message = context.Messages.Single(m => m.Id == msgId && m.Tourney.Uid == uid);
            if (message.MediaName != null)
            {
                _storageService.DeleteBlob(uid, message.MediaName);
                _storageService.DeleteBlob(uid, MessageService.GetThumbName(message.MediaName));
            }
            context.Messages.Remove(message);
            context.SaveChanges();
        }


        public void RemoveTourney(string uid, CJoliContext context)
        {
            Tourney tourney = GetTourney(uid, context);
            context.Tourneys.Remove(tourney);
            context.SaveChanges();
            ClearCache(tourney);

        }


        public Tourney RemoveTeam(string uid, int teamId, CJoliContext context)
        {
            Tourney tourney = GetTourney(uid, context);
            Team team = tourney.Teams.Single(t => t.Id == teamId);
            tourney.Phases.SelectMany(p => p.Squads).SelectMany(s => s.Positions).Where(p => p.Team == team).ToList().ForEach(p => p.Team = null);
            tourney.Teams.Remove(team);
            context.SaveChanges();
            ClearCache(tourney);

            return tourney;
        }

        public Tourney RemovePhase(string uid, int phaseId, CJoliContext context)
        {
            Tourney tourney = GetTourney(uid, context);
            Phase phase = tourney.Phases.Single(p => p.Id == phaseId);
            context.Remove(phase);
            context.SaveChanges();
            ClearCache(tourney);

            return tourney;
        }
        public Tourney RemoveSquad(string uid, int phaseId, int squadId, CJoliContext context)
        {
            Tourney tourney = GetTourney(uid, context);
            Squad squad = tourney.Phases.Single(p => p.Id == phaseId).Squads.Single(s => s.Id == squadId);
            context.Remove(squad);
            context.SaveChanges();
            ClearCache(tourney);

            return tourney;
        }
        public Tourney RemovePosition(string uid, int phaseId, int squadId, int positionId, CJoliContext context)
        {
            Tourney tourney = GetTourney(uid, context);
            Position position = tourney.Phases.Single(p => p.Id == phaseId).Squads.Single(s => s.Id == squadId).Positions.Single(p => p.Id == positionId);
            context.Remove(position);
            context.SaveChanges();
            ClearCache(tourney);

            return tourney;
        }
        public Tourney RemoveMatch(string uid, int phaseId, int squadId, int matchId, CJoliContext context)
        {
            Tourney tourney = GetTourney(uid, context);
            Match match = tourney.Phases.Single(p => p.Id == phaseId).Squads.Single(s => s.Id == squadId).Matches.Single(p => p.Id == matchId);
            context.Remove(match);
            context.SaveChanges();
            ClearCache(tourney);

            return tourney;
        }
        public Tourney RemoveRank(string uid, int rankId, CJoliContext context)
        {
            Tourney tourney = GetTourney(uid, context);
            Rank rank = tourney.Ranks.Single(r => r.Id == rankId);
            tourney.Ranks.Remove(rank);
            context.Remove(rank);
            for (int i = 0; i < tourney.Ranks.Count; i++)
            {
                tourney.Ranks[i].Order = i + 1;
            }
            context.SaveChanges();
            ClearCache(tourney);

            return tourney;
        }
        public Tourney RemoveEvent(string uid, int phaseId, int eventId, CJoliContext context)
        {
            Tourney tourney = GetTourney(uid, context);
            Event e = tourney.Phases.Single(p => p.Id == phaseId).Events.Single(s => s.Id == eventId);
            context.Remove(e);
            context.SaveChanges();
            ClearCache(tourney);

            return tourney;
        }
    }
}
