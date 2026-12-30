using cjoli.Server.Models;

namespace cjoli.Server.Dtos
{
    public record RankingDto
    {
        public TourneyDto? Tourney { get; set; }
        public ScoresDto? Scores { get; set; }
        public TeamDto? Team { get; set; }
        public List<string>? Categories { get; set; }
        public List<string>? Seasons { get; set; }
    }
}
