namespace cjoli.Server.Dtos
{
    public class MoveMatchDto
    {
        public DateTime Time { get; set; }
        public string? Location { get; set; }
        // also moves the next matches of the same day and place, by the same duration
        public bool WithNext { get; set; }
    }
}
