using System.ComponentModel.DataAnnotations;

namespace cjoli.Server.Dtos
{
    public class TeamPlayerDto
    {
        public int Id { get; set; }
        // 0: new player
        public int PlayerId { get; set; }
        [MaxLength(100)]
        public string? Name { get; set; }
        [Range(0, 999)]
        public int Number { get; set; }
        // only when it is another one for the tourney
        [Range(0, 999)]
        public int? TourneyNumber { get; set; }
        // does not play the tourney
        public bool IsAbsent { get; set; }
        public DateOnly? EndDate { get; set; }
    }
}
