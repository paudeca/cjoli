using System.ComponentModel.DataAnnotations;

namespace cjoli.Server.Dtos
{
    // a score tried by a visitor, never saved
    public class SimulatedScoreDto
    {
        public int MatchId { get; set; }
        [Range(0, 100)]
        public int ScoreA { get; set; }
        [Range(0, 100)]
        public int ScoreB { get; set; }
    }
}
