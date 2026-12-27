namespace cjoli.Server.Models
{
    // what is particular to one tourney; no row: present with the usual number
    public class TourneyPlayer
    {
        public int Id { get; set; }
        public required TeamPlayer TeamPlayer { get; set; }
        public required Tourney Tourney { get; set; }
        public int? Number { get; set; }
        public bool IsAbsent { get; set; }
    }
}
