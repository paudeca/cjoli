using Google.Apis.Auth.OAuth2;
using System.Net.Http.Headers;

namespace cjoli.Server.Services
{
    // notifies the phones by Firebase. They subscribe themselves to the topic of their team: we keep nothing about them
    public class PushService
    {
        // created by the mobile app
        private const string MATCHES = "matches";
        public const string PHOTOS = "photos"; // silent

        private const int MAX_TOPICS = 5; // in one Firebase condition

        private static readonly HttpClient _http = new HttpClient { Timeout = TimeSpan.FromSeconds(10) };

        private readonly ILogger<PushService> _logger;
        private readonly ServiceAccountCredential? _credential;

        public PushService(IConfiguration configuration, ILogger<PushService> logger)
        {
            _logger = logger;
            // the json key of a Google service account. Without it nothing is sent
            string? key = configuration["FirebasePushKey"];
            if (string.IsNullOrEmpty(key))
            {
                return;
            }
            try
            {
                _credential = (ServiceAccountCredential)GoogleCredential.FromJson(key)
                    .CreateScoped("https://www.googleapis.com/auth/firebase.messaging").UnderlyingCredential;
            }
            catch (Exception ex)
            {
                // a wrong key must not stop the site
                _logger.LogError(ex, "FirebasePushKey is not valid");
            }
        }

        // a new message with the same tag replaces the old one on the phone. path: the page opened by a tap
        public virtual async Task Send(IEnumerable<int> teamIds, string tag, string title, string body, string path, CancellationToken ct, string channel = MATCHES)
        {
            if (_credential == null)
            {
                return;
            }
            try
            {
                foreach (var ids in teamIds.Chunk(MAX_TOPICS))
                {
                    await SendToTeams(_credential, ids, tag, title, body, path, channel, ct);
                }
            }
            catch (Exception ex)
            {
                // sent in the background: nobody else sees the error
                _logger.LogError(ex, "Message {Tag} not sent", tag);
            }
        }

        private async Task SendToTeams(ServiceAccountCredential credential, int[] teamIds, string tag, string title, string body, string path, string channel, CancellationToken ct)
        {
            var message = new
            {
                condition = string.Join(" || ", teamIds.Select(id => $"'team-{id}' in topics")),
                notification = new { title, body },
                data = new { path },
                android = new { priority = "HIGH", ttl = "10800s", notification = new { channel_id = channel, tag } }
            };
            var request = new HttpRequestMessage(HttpMethod.Post, $"https://fcm.googleapis.com/v1/projects/{credential.ProjectId}/messages:send")
            {
                Content = JsonContent.Create(new { message })
            };
            string token = await credential.GetAccessTokenForRequestAsync(cancellationToken: ct);
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
            var response = await _http.SendAsync(request, ct);
            if (!response.IsSuccessStatusCode)
            {
                _logger.LogError("Firebase refused the message {Tag}: {Status} {Error}", tag, response.StatusCode, await response.Content.ReadAsStringAsync(ct));
            }
        }
    }
}
