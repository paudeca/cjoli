using cjoli.Server.Models;
using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace cjoli.Server.Dtos
{
    public class ScoreEntryDto
    {
        [JsonConverter(typeof(JsonStringEnumConverter))]
        public ScoreEntrySource Source { get; set; }
        [Range(0, 100)]
        public int ScoreA { get; set; }
        [Range(0, 100)]
        public int ScoreB { get; set; }
        public DateTime Time { get; set; }
    }
}
