using cjoli.Server.Services.Rules;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using System.Text.Json.Serialization;

namespace cjoli.Server.Models
{
    public class Tourney
    {
        [Key]
        public int Id { get; set; }
        [Required]
        public required string Uid { get; set; }
        public required string Name { get; set; }
        public DateTime StartTime { get; set; }
        public DateTime EndTime { get; set; }
        public DateTime? DisplayTime { get; set; }
        // the display time of a tourney not ready: out of the list too, unlike a tourney with a real date
        public static readonly DateTime HiddenTime = new DateTime(9999, 12, 31);
        [NotMapped]
        public bool IsHidden => DisplayTime >= HiddenTime;
        public string? Season { get; set; }
        public string? Category { get; set; }
        public string? Rule { get; set; }
        public string? WhatsappNumber { get; set; }
        public string? WhatsappNotif { get; set; }
        public string? Tournify { get; set; }
        public bool HasTournifySynchroName { get; set; }
        public string? RuleConfig { get; set; }
        // in minutes, 0 or null: unknown
        public int? MatchDuration { get; set; }
        public string? WebhookConfig { get; set; }
        // the club which hosts it: gives its logo in the list of tourneys
        public int? HostTeamId { get; set; }
        public Team? HostTeam { get; set; }
        // of the organizer, sent to the phones and shown on the tourney
        [MaxLength(200)]
        public string? Announcement { get; set; }
        public DateTime? AnnouncementTime { get; set; }

        [NotMapped]
        public IRule? Config { get; set; }

        public IList<Team> Teams { get; set; } = new List<Team>();
        public List<Phase> Phases { get; set; } = new List<Phase>();
        public IList<Rank> Ranks { get; set; } = new List<Rank>();
        public IList<TeamData> TeamDatas { get; set; } = new List<TeamData>();
        public IList<Message> Messages { get; set; } = new List<Message>();

    }

    public class TourneyWebhook
    {
        [JsonPropertyName("url")]
        public string? Url { get; set; }
    }
}
