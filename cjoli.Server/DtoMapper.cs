using cjoli.Server.Dtos;
using cjoli.Server.Models;
using cjoli.Server.Models.AI;
using cjoli.Server.Services.Rules;
using Riok.Mapperly.Abstractions;

namespace cjoli.Server
{
    // the `?.` on required relations are needed: EF leaves them null when they are not included
    [Mapper(RequiredMappingStrategy = RequiredMappingStrategy.Target)]
    public static partial class DtoMapper
    {
        public static partial TourneyDto ToDto(this Tourney tourney);
        public static partial MatchEventDto ToDto(this MatchEvent matchEvent);
        public static partial List<MessageDto> ToDto(this List<Message> messages);
        public static partial List<UserDto> ToDto(this List<User> users);

        [MapperIgnoreTarget(nameof(UserDto.Password))]
        public static partial UserDto ToDto(this User user);

        // filled after the mapping
        [MapperIgnoreTarget(nameof(RankingDto.Team))]
        [MapperIgnoreTarget(nameof(RankingDto.History))]
        [MapperIgnoreTarget(nameof(RankingDto.Categories))]
        [MapperIgnoreTarget(nameof(RankingDto.Seasons))]
        public static partial RankingDto ToDto(this Ranking ranking);

        private static partial TourneyConfigDto ToDto(IRule rule);

        [UserMapping(Default = true)]
        private static SquadDto ToDto(Squad squad)
        {
            var dto = MapSquad(squad);
            dto.IsBracket = squad.Type == SquadType.Bracket;
            return dto;
        }

        [MapperIgnoreTarget(nameof(SquadDto.TeamId))]
        [MapperIgnoreTarget(nameof(SquadDto.IsBracket))]
        private static partial SquadDto MapSquad(Squad squad);

        [UserMapping(Default = true)]
        public static PositionDto ToDto(this Position position)
        {
            var dto = MapPosition(position);
            dto.TeamId = position.Team?.Id ?? 0;
            dto.SquadId = position.Squad?.Id ?? 0;
            return dto;
        }

        [MapperIgnoreTarget(nameof(PositionDto.TeamId))]
        [MapperIgnoreTarget(nameof(PositionDto.SquadId))]
        private static partial PositionDto MapPosition(Position position);

        private static ParentPositionDto ToDto(ParentPosition parent)
        {
            var phase = parent.Squad != null ? parent.Squad.Phase : parent.Phase;
            return new ParentPositionDto()
            {
                Value = parent.Value,
                SquadId = parent.Squad?.Id ?? 0,
                Squad = parent.Squad?.Name,
                PhaseId = phase?.Id ?? 0,
                Phase = phase?.Name
            };
        }

        [UserMapping(Default = true)]
        public static MatchDto ToDto(this Match match)
        {
            var dto = MapMatch(match);
            dto.ScoreEntries = match.TeamEntries.Select(ToDto).ToList();
            dto.ScoreValidationTime = match.GetScoreValidationTime();
            dto.PositionA = match.PositionA?.Value ?? 0;
            dto.PositionIdA = match.PositionA?.Id ?? 0;
            dto.PositionB = match.PositionB?.Value ?? 0;
            dto.PositionIdB = match.PositionB?.Id ?? 0;
            dto.SquadId = match.Squad?.Id ?? 0;
            dto.PhaseId = match.Squad?.Phase?.Id ?? 0;
            dto.UserMatch = match.UserMatches.FirstOrDefault(u => u.Match == match && u.User != null) is { } userMatch ? ToDto(userMatch) : null;
            dto.Estimate = match.Estimates.OrderByDescending(s => s.User).FirstOrDefault() is { } estimate ? ToDto(estimate) : null;
            dto.WinnerA = match.Winner != null && match.Winner == match.PositionA;
            dto.WinnerB = match.Winner != null && match.Winner == match.PositionB;
            return dto;
        }

        [MapperIgnoreTarget(nameof(MatchDto.TeamIdA))]
        [MapperIgnoreTarget(nameof(MatchDto.TeamIdB))]
        [MapperIgnoreTarget(nameof(MatchDto.Phases))]
        [MapperIgnoreTarget(nameof(MatchDto.ScoreEntries))]
        [MapperIgnoreTarget(nameof(MatchDto.ScoreValidationTime))]
        [MapperIgnoreTarget(nameof(MatchDto.PositionA))]
        [MapperIgnoreTarget(nameof(MatchDto.PositionIdA))]
        [MapperIgnoreTarget(nameof(MatchDto.PositionB))]
        [MapperIgnoreTarget(nameof(MatchDto.PositionIdB))]
        [MapperIgnoreTarget(nameof(MatchDto.SquadId))]
        [MapperIgnoreTarget(nameof(MatchDto.PhaseId))]
        [MapperIgnoreTarget(nameof(MatchDto.UserMatch))]
        [MapperIgnoreTarget(nameof(MatchDto.Estimate))]
        [MapperIgnoreTarget(nameof(MatchDto.WinnerA))]
        [MapperIgnoreTarget(nameof(MatchDto.WinnerB))]
        private static partial MatchDto MapMatch(Match match);

        private static partial ScoreEntryDto ToDto(ScoreEntry entry);
        private static partial MatchEstimateDto ToDto(MatchEstimate estimate);

        public static MatchWebhookDto ToWebhookDto(this Match match) => new()
        {
            Id = match.Id,
            Action = match.Done ? "save" : "cancel",
            TeamA = match.PositionA?.Team?.Name,
            TeamB = match.PositionB?.Team?.Name,
            ScoreA = match.ScoreA,
            ScoreB = match.ScoreB,
            Time = match.Time,
            Tourney = match.Tourney?.Uid
        };

        [UserMapping(Default = true)]
        private static UserMatchDto ToDto(UserMatch userMatch)
        {
            var dto = MapUserMatch(userMatch);
            dto.MatchId = userMatch.Match?.Id ?? 0;
            dto.UserID = userMatch.User?.Id ?? 0;
            dto.Time = userMatch.Match?.Time ?? default;
            return dto;
        }

        [MapperIgnoreTarget(nameof(UserMatchDto.MatchId))]
        [MapperIgnoreTarget(nameof(UserMatchDto.UserID))]
        [MapperIgnoreTarget(nameof(UserMatchDto.Time))]
        private static partial UserMatchDto MapUserMatch(UserMatch userMatch);

        [UserMapping(Default = true)]
        private static EventDto ToDto(Event e)
        {
            var dto = MapEvent(e);
            dto.PositionIds = e.Positions.Select(p => p.Id).ToList();
            dto.SquadIds = e.Positions.GroupBy(p => p.Squad).Select(s => s.Key!.Id).ToList();
            return dto;
        }

        [MapperIgnoreTarget(nameof(EventDto.PositionIds))]
        [MapperIgnoreTarget(nameof(EventDto.SquadIds))]
        private static partial EventDto MapEvent(Event e);

        [UserMapping(Default = true)]
        public static TeamDto ToDto(this Team team)
        {
            var dto = MapTeam(team);
            dto.Datas = team.TeamDatas.FirstOrDefault() is { } data ? ToDto(data) : null;
            dto.Alias = team.Alias?.Name;
            dto.Logo = team.Logo ?? team.Alias?.Logo;
            return dto;
        }

        [MapperIgnoreTarget(nameof(TeamDto.Roster))]
        [MapperIgnoreTarget(nameof(TeamDto.Datas))]
        [MapperIgnoreTarget(nameof(TeamDto.Alias))]
        [MapperIgnoreTarget(nameof(TeamDto.Logo))]
        private static partial TeamDto MapTeam(Team team);

        private static partial TeamDataDto ToDto(TeamData data);

        [UserMapping(Default = true)]
        private static RankDto ToDto(Rank rank)
        {
            var dto = MapRank(rank);
            dto.SquadId = rank.Squad?.Id ?? 0;
            dto.Squad = rank.Squad?.Name;
            dto.PhaseId = rank.Squad?.Phase?.Id ?? 0;
            dto.Phase = rank.Squad?.Phase?.Name;
            return dto;
        }

        [MapperIgnoreTarget(nameof(RankDto.TeamId))]
        [MapperIgnoreTarget(nameof(RankDto.SquadId))]
        [MapperIgnoreTarget(nameof(RankDto.Squad))]
        [MapperIgnoreTarget(nameof(RankDto.PhaseId))]
        [MapperIgnoreTarget(nameof(RankDto.Phase))]
        private static partial RankDto MapRank(Rank rank);

        [UserMapping(Default = true)]
        private static UserConfigDto ToDto(UserConfig config)
        {
            var dto = MapUserConfig(config);
            dto.TourneyId = config.Tourney?.Id ?? 0;
            dto.FavoriteTeamId = config.FavoriteTeam?.Id ?? 0;
            return dto;
        }

        [MapperIgnoreTarget(nameof(UserConfigDto.TourneyId))]
        [MapperIgnoreTarget(nameof(UserConfigDto.FavoriteTeamId))]
        private static partial UserConfigDto MapUserConfig(UserConfig config);

        [MapperIgnoreTarget(nameof(TourneyAI.Scores))]
        public static partial TourneyAI ToAI(this TourneyDto tourney);

        [UserMapping(Default = true)]
        private static SquadAI ToAI(SquadDto squad)
        {
            var ai = MapSquadAI(squad);
            ai.Matches = squad.Matches.Where(m => m.Done).Select(ToAI).ToList();
            return ai;
        }

        [MapperIgnoreTarget(nameof(SquadAI.Matches))]
        private static partial SquadAI MapSquadAI(SquadDto squad);

        [MapperIgnoreTarget(nameof(MatchAI.TeamA))]
        [MapperIgnoreTarget(nameof(MatchAI.TeamB))]
        private static partial MatchAI ToAI(MatchDto match);

        [MapperIgnoreTarget(nameof(RankAI.Team))]
        private static partial RankAI ToAI(RankDto rank);
    }
}
