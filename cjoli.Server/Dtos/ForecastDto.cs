using System.ComponentModel.DataAnnotations;

namespace cjoli.Server.Dtos
{
    public class ForecastDto
    {
        public int MatchId { get; set; }
        [Range(0, 100)]
        public int ScoreA { get; set; }
        [Range(0, 100)]
        public int ScoreB { get; set; }
    }
}
