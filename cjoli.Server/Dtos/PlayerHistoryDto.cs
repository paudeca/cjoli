namespace cjoli.Server.Dtos
{
    // the events of a team in one tourney
    public class PlayerHistoryDto
    {
        public string? Season { get; set; }
        public DateTime StartTime { get; set; }
        // players declared for this tourney only
        public string? Players { get; set; }
        // numbers of this tourney, by TeamPlayer id
        public Dictionary<int, int> Numbers { get; set; } = new Dictionary<int, int>();
        // TeamPlayer ids
        public List<int> Absents { get; set; } = new List<int>();
        public List<MatchEventDto> Events { get; set; } = new List<MatchEventDto>();
    }
}
