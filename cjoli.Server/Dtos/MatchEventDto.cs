using cjoli.Server.Models;
using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace cjoli.Server.Dtos
{
    public class MatchEventDto
    {
        public int Id { get; set; }
        [JsonConverter(typeof(JsonStringEnumConverter))]
        public MatchEventType Type { get; set; }
        [RegularExpression("A|B")]
        public string? Team { get; set; }
        [Range(0, 200)]
        public int Minute { get; set; }
        [Range(0, 999)]
        public int? Player { get; set; }
        [Range(0, 999)]
        public int? Assist1 { get; set; }
        [Range(0, 999)]
        public int? Assist2 { get; set; }
        [Range(0, 60)]
        public int? Duration { get; set; }
        [MaxLength(200)]
        public string? Text { get; set; }
    }
}
