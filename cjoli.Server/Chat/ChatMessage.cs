namespace cjoli.Server.Chat
{
    public class ChatMessage
    {
        // user or assistant
        public required string Type { get; set; }
        public required string Message { get; set; }
    }
}
