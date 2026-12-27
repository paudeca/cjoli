namespace cjoli.Server.Models
{
    public enum MatchEventType
    {
        // stored values: 2 was the timeout
        Goal = 0, Penalty = 1, Note = 3, Start = 4
    }

    // one line of the match sheet
    public class MatchEvent
    {
        public int Id { get; set; }
        public required Match Match { get; set; }
        public MatchEventType Type { get; set; }
        // "A" or "B" like the match: the team of a position can change
        public string? Team { get; set; }
        public int Minute { get; set; }
        // shirt numbers
        public int? Player { get; set; }
        public int? Assist1 { get; set; }
        public int? Assist2 { get; set; }
        // penalty, in minutes
        public int? Duration { get; set; }
        public string? Text { get; set; }
    }
}
