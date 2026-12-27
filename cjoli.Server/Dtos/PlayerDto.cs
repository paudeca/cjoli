namespace cjoli.Server.Dtos
{
    public class PlayerDto
    {
        public int Id { get; set; }
        public required string Name { get; set; }
        // to choose between two players with the same name
        public List<string> Teams { get; set; } = new List<string>();
    }
}
