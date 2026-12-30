namespace cjoli.Server.Models.AI
{
    public class ScoreAI
    {
        // null for the total of the tourney
        public int? Rank { get; set; }
        public string? Team { get; set; }
        public double Points { get; set; }
        public int Game { get; set; }
        public int Win { get; set; }
        public int Draw { get; set; }
        public int Loss { get; set; }
        public int GoalFor { get; set; }
        public int GoalAgainst { get; set; }
        public int GoalDiff { get; set; }
    }
}
