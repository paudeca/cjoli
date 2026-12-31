namespace cjoli.Server.Dtos
{
    // the result of a team in one tourney
    public class TourneyResultDto
    {
        // only once it is won
        public int? Place { get; set; }
        public int Total { get; set; }
        public int Game { get; set; }
        public int Win { get; set; }
        public int Neutral { get; set; }
        public int Loss { get; set; }
    }
}
