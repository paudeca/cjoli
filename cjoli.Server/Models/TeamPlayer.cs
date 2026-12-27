namespace cjoli.Server.Models
{
    public class TeamPlayer
    {
        public int Id { get; set; }
        public required Player Player { get; set; }
        public required Team Team { get; set; }
        // a team plays in several categories, with other players
        public string? Category { get; set; }
        public int Number { get; set; }
        // last day in the team: not proposed to the tourneys starting later
        public DateOnly? EndDate { get; set; }
        public IList<TourneyPlayer> TourneyPlayers { get; set; } = new List<TourneyPlayer>();
    }
}
