namespace cjoli.Server.Dtos
{
    // what waits for an admin
    public class ToDoDto
    {
        public int WaitingPhotos { get; set; }
        // French time, null: nothing received from Tournify since the start of the server
        public DateTime? LastSynchro { get; set; }
    }
}
