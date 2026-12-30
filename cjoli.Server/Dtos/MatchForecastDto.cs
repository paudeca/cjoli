namespace cjoli.Server.Dtos
{
    public class MatchForecastDto
    {
        public int UserId { get; set; }
        public required string Login { get; set; }
        public int ScoreA { get; set; }
        public int ScoreB { get; set; }
        public int BetScore { get; set; }
    }
}
