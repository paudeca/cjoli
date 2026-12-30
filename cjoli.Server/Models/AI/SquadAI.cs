namespace cjoli.Server.Models.AI
{
    public class SquadAI
    {
        public required string Name { get; set; }

        // null for a bracket
        public List<ScoreAI>? Ranking { get; set; }
        public List<MatchAI> Matches { get; set; } = new List<MatchAI>();
    }
}
