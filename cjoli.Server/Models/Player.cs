namespace cjoli.Server.Models
{
    // the same person in all the teams and the tourneys
    public class Player
    {
        public int Id { get; set; }
        public required string Name { get; set; }
        public IList<TeamPlayer> TeamPlayers { get; set; } = new List<TeamPlayer>();
    }
}
