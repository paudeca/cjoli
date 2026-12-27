using System.ComponentModel.DataAnnotations;

namespace cjoli.Server.Models
{
    // whoever has the link can fill in the scores until the end of the tourney
    public class ShareLink
    {
        public int Id { get; set; }
        [MaxLength(64)]
        public required string Token { get; set; }
        public required Tourney Tourney { get; set; }
        // null: link of the scoring table
        public Team? Team { get; set; }
    }
}
