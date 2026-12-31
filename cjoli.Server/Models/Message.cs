using System.ComponentModel.DataAnnotations;

namespace cjoli.Server.Models
{
    public class Message
    {
        [Key]
        public int Id { get; set; }
        public required string MessageId { get; set; }
        public required string From { get; set; }
        public required string To { get; set; }
        public required string MessageType { get; set; }
        public string? Body { get; set; }
        public string? MediaUrl { get; set; }
        public string? MediaContentType { get; set; }
        public string? MediaName { get; set; }
        // null for the photos received before the small versions
        public string? ThumbUrl { get; set; }
        public DateTime Time { get; set; }
        public required Tourney Tourney { get; set; }
        public bool IsPublished { get; set; }
        // kept once an admin has decided: publishing it again is not a new photo
        public bool IsReported { get; set; }
        // taken out of the gallery by an admin: neither visible nor to validate
        public bool IsHidden { get; set; }
        public required string Destination { get; set; }
    }
}
