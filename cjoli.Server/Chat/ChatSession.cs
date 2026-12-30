using OpenAI.Chat;

namespace cjoli.Server.Chat
{
    public class ChatSession
    {
        public required string Prompt { get; init; }
        // json of the tourney
        public string? Data { get; init; }
        public List<OpenAI.Chat.ChatMessage> Messages = [];

        public void AddUserMessage(string message)
        {
            Messages.Add(new UserChatMessage(message));
        }

        public void AddSystemMessage(string message)
        {
            Messages.Add(new SystemChatMessage(message));
        }

        public void AddAssistantMessage(string message)
        {
            Messages.Add(new AssistantChatMessage(message));
        }
    }
}
