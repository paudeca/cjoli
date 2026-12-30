namespace cjoli.Server.Chat
{
    // without message: no answer, the page tells it
    public record ChatReply(string? Message, List<string> Suggestions);
}
