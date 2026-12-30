using OpenAI.Chat;

namespace cjoli.Server.Chat
{
    public class ChatSession
    {
        public required string Prompt { get; init; }
        // json of the tourney, replaced before each question
        public string? Data { get; set; }
        public List<OpenAI.Chat.ChatMessage> Messages = [];
        public List<ChatMessage> ChatMessages = [];

        public void AddUserMessage(string message)
        {
            Messages.Add(new UserChatMessage(message));
            ChatMessages.Add(new() { Type = "user", Message = message, Time = DateTime.Now });
        }

        public void AddSystemMessage(string message)
        {
            Messages.Add(new SystemChatMessage(message));
        }

        public void AddAssistantMessage(string message)
        {
            Messages.Add(new AssistantChatMessage(message));
            ChatMessages.Add(new() { Type = "assistant", Message = message, Time = DateTime.Now });
        }
    }
}
