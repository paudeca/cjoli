namespace cjoli.Server.Chat
{
    // without message: the chat is opened. The history comes with each question, a cut loses nothing
    public record ChatQuestion(string? Message, List<ChatMessage>? History);
}
