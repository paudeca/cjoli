namespace cjoli.Server.Models.AI
{
    // null when it says nothing: not written in the json
    public class MatchAI
    {
        public string? Type { get; set; }
        public string? TeamA { get; set; }
        public string? TeamB { get; set; }
        public bool Done { get; set; }
        public int? ScoreA { get; set; }
        public int? ScoreB { get; set; }
        public string? Winner { get; set; }
        public bool? Forfeit { get; set; }
        public bool? Shot { get; set; }
        public string? Location { get; set; }
        public DateTime Time { get; set; }
    }
}
