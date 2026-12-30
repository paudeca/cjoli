namespace cjoli.Server.Dtos
{
    public class BetTeamDto
    {
        public int TeamId { get; set; }
        // average of the best players
        public double Score { get; set; }
        public int Players { get; set; }
    }
}
