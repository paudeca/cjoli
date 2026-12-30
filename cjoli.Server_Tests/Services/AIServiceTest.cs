using cjoli.Server;
using cjoli.Server.Dtos;
using cjoli.Server.Models;
using cjoli.Server.Services;
using Microsoft.EntityFrameworkCore.Storage;
using Moq;
using OpenAI.Chat;
using System.ClientModel;
using System.ClientModel.Primitives;
using System.Text.Json;

namespace cjoli.Server_Tests.Services
{
    [Collection("CJoli")]
    public class AIServiceTest : AbstractTest, IDisposable
    {
        private readonly AIService _service;
        private readonly CJoliService _cjoliService;
        private readonly UserService _userService;
        private readonly IDbContextTransaction _transaction;
        private readonly Mock<ChatClient> _client;
        private List<ChatMessage> _sent = [];

        public AIServiceTest(AIService service, CJoliService cjoliService, UserService userService, CJoliContext context, Mock<ChatClient> client) : base(context)
        {
            _service = service;
            _cjoliService = cjoliService;
            _userService = userService;
            _transaction = _context.Database.BeginTransaction();
            _client = client;
        }

        public void Dispose()
        {
            _client.Reset();
            _transaction.Rollback();
        }

        private void SetResponse(string message, ChatFinishReason reason = ChatFinishReason.Stop)
        {
#pragma warning disable OPENAI001 // the factory is experimental in the library
            var completion = OpenAIChatModelFactory.ChatCompletion(finishReason: reason, content: new ChatMessageContent(message));
#pragma warning restore OPENAI001
            _client.Setup(x => x.CompleteChatAsync(It.IsAny<IEnumerable<ChatMessage>>(), It.IsAny<ChatCompletionOptions>(), It.IsAny<CancellationToken>()))
                .Callback((IEnumerable<ChatMessage> messages, ChatCompletionOptions _, CancellationToken _) => _sent = messages.ToList())
                .ReturnsAsync(ClientResult.FromValue(completion, Mock.Of<PipelineResponse>()));
        }

        private async Task<RankingDto> CreateRanking(Action<Tourney>? update = null)
        {
            var tourney = CreateTourney();
            update?.Invoke(tourney);
            _context.SaveChanges();
            _cjoliService.ClearCache(tourney.Uid, CreateUser(), _context);
            return await _cjoliService.CreateRanking(tourney.Uid, null, false, _context, CancellationToken.None);
        }

        [Fact]
        public async Task PromptMessage()
        {
            SetResponse("myMessage");
            var session = _service.CreateSessionForChat("fr", null, await CreateRanking());

            Assert.Equal("myMessage", await _service.PromptMessage(session));
            Assert.Equal("myMessage", session.ChatMessages.Single().Message);
        }

        [Fact]
        public async Task PromptReply()
        {
            SetResponse("""{"message":"team1","suggestions":["a","","b","b","c","d"]}""");
            var session = _service.CreateSessionForChat("fr", null, await CreateRanking());
            session.AddUserMessage("Qui est premier ?");

            var reply = await _service.PromptReply(session, CancellationToken.None);

            Assert.Equal("team1", reply.Message);
            Assert.Equal(["a", "b", "c"], reply.Suggestions);
            Assert.Equal("Qui est premier ?", _sent.Last().Content[0].Text);
            Assert.Equal(["user", "assistant"], session.ChatMessages.Select(m => m.Type));
        }

        [Fact]
        public async Task PromptReply_Cut()
        {
            SetResponse("""{"message":"tea""", ChatFinishReason.Length);
            var session = _service.CreateSessionForChat("fr", null, await CreateRanking());

            Assert.Null((await _service.PromptReply(session, CancellationToken.None)).Message);
        }

        [Fact]
        public async Task CreateData()
        {
            var dto = await CreateRanking(tourney =>
            {
                var match = Match(tourney);
                match.Done = true;
                match.ScoreA = 0;
                match.ScoreB = 2;
            });

            var phases = JsonDocument.Parse(AIService.CreateData(dto)).RootElement.GetProperty("phases");

            var squad = phases[0].GetProperty("squads")[0];
            var done = squad.GetProperty("matches")[0];
            Assert.True(done.GetProperty("done").GetBoolean());
            Assert.Equal(0, done.GetProperty("scoreA").GetInt32());
            Assert.Equal("team2", done.GetProperty("winner").GetString());
            Assert.Equal(["team2", "team1"], squad.GetProperty("ranking").EnumerateArray().Select(r => r.GetProperty("team").GetString()));
            Assert.Equal(1, squad.GetProperty("ranking")[0].GetProperty("rank").GetInt32());

            // the next match, with the teams of the ranking and without a score
            var next = phases[1].GetProperty("squads")[0].GetProperty("matches")[0];
            Assert.False(next.GetProperty("done").GetBoolean());
            Assert.Equal("team2", next.GetProperty("teamA").GetString());
            Assert.False(next.TryGetProperty("scoreA", out _));
        }

        [Fact]
        public async Task CreateData_UnknownTeam()
        {
            var phases = JsonDocument.Parse(AIService.CreateData(await CreateRanking())).RootElement.GetProperty("phases");

            var next = phases[1].GetProperty("squads")[0].GetProperty("matches")[0];
            Assert.Equal("position2-1", next.GetProperty("teamA").GetString());
        }

        [Fact]
        public async Task FavoriteTeam()
        {
            var dto = await CreateRanking();
            var team = dto.Tourney!.Teams.First();

            Assert.Contains($"préférée de l'utilisateur est {team.Name}", _service.CreateSessionForChat("fr", team.Id, dto).Prompt);
            Assert.DoesNotContain("préférée de l'utilisateur est", _service.CreateSessionForChat("xx", 0, dto).Prompt);
        }

        [Fact]
        public async Task Prompt_UserWithoutConfig()
        {
            SetResponse("news");
            var user = CreateUser("USER");
            var dto = await CreateRanking();

            Assert.Equal("news", await _service.Prompt("uid", "fr", user.Login, dto, _context));
        }

        [Fact]
        public void Register_WithoutAnswer()
        {
            _client.Setup(x => x.CompleteChatAsync(It.IsAny<IEnumerable<ChatMessage>>(), It.IsAny<ChatCompletionOptions>(), It.IsAny<CancellationToken>()))
                .ThrowsAsync(new HttpRequestException());

            Assert.Equal("new", _userService.Register(new UserDto { Login = "new", Password = "password" }, _context).Login);
        }

        [Fact]
        public void Register_Insult()
        {
            SetResponse("true");

            Assert.ThrowsAny<Exception>(() => _userService.Register(new UserDto { Login = "insult", Password = "password" }, _context));
        }
    }
}
