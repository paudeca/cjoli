namespace cjoli.Server.Dtos
{
    public class ShareLinkDto
    {
        public int Id { get; set; }
        public required string Token { get; set; }
        // null: scoring table
        public int? TeamId { get; set; }
    }

    // what the links of the visitor allow
    public class ShareRightsDto
    {
        public bool IsTable { get; set; }
        public List<int> TeamIds { get; set; } = new List<int>();
    }
}
