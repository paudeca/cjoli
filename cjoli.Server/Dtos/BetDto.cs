namespace cjoli.Server.Dtos
{
    public class BetDto
    {
        public List<BetScoreDto> Scores { get; set; } = new List<BetScoreDto>();
        public List<UserDto> Users { get; set; } = new List<UserDto>();
        public List<BetTeamDto> Teams { get; set; } = new List<BetTeamDto>();

    }
}
