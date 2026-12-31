using System.ComponentModel.DataAnnotations;

namespace cjoli.Server.Dtos
{
    public class AnnouncementDto
    {
        // empty: removes it
        [MaxLength(200)]
        public string? Text { get; set; }
    }
}
