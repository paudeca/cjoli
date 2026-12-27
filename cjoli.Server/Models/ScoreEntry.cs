using System.ComponentModel.DataAnnotations;

namespace cjoli.Server.Models
{
    public enum ScoreEntrySource
    {
        // side of the match, like the events: the team of a position can change
        TeamA, TeamB,
        Table, Admin,
        // the entries of the teams became the final score
        Auto
    }

    // who gave which score and when: never updated, the last one of each team counts
    public class ScoreEntry
    {
        public int Id { get; set; }
        public required Match Match { get; set; }
        public ScoreEntrySource Source { get; set; }
        public int ScoreA { get; set; }
        public int ScoreB { get; set; }
        public bool ForfeitA { get; set; }
        public bool ForfeitB { get; set; }
        public DateTime Time { get; set; }
        // of the admin
        [MaxLength(200)]
        public string? Login { get; set; }
        // the match was reopened since
        public bool IsCancelled { get; set; }
    }
}
