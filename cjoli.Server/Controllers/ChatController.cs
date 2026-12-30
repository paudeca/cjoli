using cjoli.Server.Chat;
using cjoli.Server.Models;
using cjoli.Server.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Serilog.Context;
using System.Net.WebSockets;
using System.Text.Json;
using System.Threading.RateLimiting;
using cjoli.Server.Extensions;

namespace cjoli.Server.Controllers
{
    [ApiController]
    [Route("[controller]")]
    public class ChatController : ControllerBase
    {
        private readonly AIService _service;
        private readonly CJoliService _cjoliService;
        private readonly CJoliContext _context;
        private readonly ILogger _logger;

        public ChatController(AIService service, CJoliService cjoliService, CJoliContext context, ILogger<ChatController> logger)
        {
            _service = service;
            _cjoliService = cjoliService;
            _context = context;
            _logger = logger;
        }


        [HttpGet]
        [Route("{uuid}/ws")]
        [EnableRateLimiting("public")]
        public async Task Get(string uuid, [FromQuery] string? lang, [FromQuery] int? favoriteTeamId, CancellationToken ct)
        {
            try
            {
                _logger.LogInformation($"Start a new session chat with uuid:{uuid}, lang:{lang}");
                using (LogContext.PushProperty("uid", uuid))
                {
                    if (HttpContext.WebSockets.IsWebSocketRequest)
                    {
                        using var webSocket = await HttpContext.WebSockets.AcceptWebSocketAsync();
                        _logger.LogDebug("webSocket created");
                        await Bot(webSocket, uuid, lang, favoriteTeamId, ct);
                    }
                    else
                    {
                        HttpContext.Response.StatusCode = StatusCodes.Status400BadRequest;
                    }
                }
            }
            catch (Exception e)
            {
                _logger.LogError(e, "Unable to start chat");
                throw;
            }
        }

        // anonymous: a socket has no header, so nothing here can depend on the user
        private async Task Bot(WebSocket webSocket, string uuid, string? lang, int? favoriteTeamId, CancellationToken ct)
        {
            using var limiter = new FixedWindowRateLimiter(new() { PermitLimit = 10, Window = TimeSpan.FromMinutes(1) });
            try
            {
                var buffer = new byte[1024 * 32];
                while (true)
                {
                    var result = await webSocket.ReceiveAsync(new ArraySegment<byte>(buffer), ct);
                    int count = result.Count;
                    while (!result.EndOfMessage && count < buffer.Length)
                    {
                        result = await webSocket.ReceiveAsync(new ArraySegment<byte>(buffer, count, buffer.Length - count), ct);
                        count += result.Count;
                    }
                    if (result.CloseStatus.HasValue)
                    {
                        await webSocket.CloseAsync(result.CloseStatus.Value, result.CloseStatusDescription, ct);
                        break;
                    }
                    if (!result.EndOfMessage)
                    {
                        await webSocket.CloseAsync(WebSocketCloseStatus.MessageTooBig, null, ct);
                        break;
                    }

                    var reply = new ChatReply(null, []);
                    using var lease = limiter.AttemptAcquire();
                    if (lease.IsAcquired)
                    {
                        try
                        {
                            var question = JsonSerializer.Deserialize<ChatQuestion>(buffer.AsSpan(0, count), JsonSerializerOptions.Web)!;
                            // the chat stays open during the matches: read the last scores, not the entities already loaded
                            _context.ChangeTracker.Clear();
                            var dto = await _cjoliService.CreateRanking(uuid, null, false, _context, ct);
                            var session = _service.CreateSessionForChat(lang, favoriteTeamId, dto);
                            _service.AddQuestion(session, question);
                            reply = await _service.PromptReply(session, ct);
                            _logger.LogInformationWithData("chat", new { Question = question.Message, Answer = reply.Message });
                        }
                        catch (Exception ex) when (!ct.IsCancellationRequested)
                        {
                            _logger.LogError(ex, $"Unable to answer. Uuid: {uuid}.");
                        }
                    }
                    await webSocket.SendAsync(
                        JsonSerializer.SerializeToUtf8Bytes(reply, JsonSerializerOptions.Web),
                        WebSocketMessageType.Text,
                        true,
                        ct);
                }
            }
            catch (WebSocketException ex) when (ex.WebSocketErrorCode == WebSocketError.ConnectionClosedPrematurely || ex.WebSocketErrorCode == WebSocketError.InvalidState)
            {
                _logger.LogWarning($"WebSocket connection closed prematurely. Uuid: {uuid}. Error: {ex.Message}");
            }
            catch (OperationCanceledException) when (ct.IsCancellationRequested)
            {
                // the page is closed
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"An error occurred in the Bot WebSocket loop. Uuid: {uuid}.");
            }
        }
    }

}
