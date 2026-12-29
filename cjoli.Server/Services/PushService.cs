using Google.Apis.Auth.OAuth2;
using System.Net.Http.Headers;

namespace cjoli.Server.Services
{
    // notifies the phones by Firebase. They subscribe themselves to the topic of their team: we keep nothing about them
    public class PushService
    {
        private const string CHANNEL = "matches"; // created by the mobile app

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

        // a new message with the same tag replaces the old one on the phone
        public virtual async Task Send(IEnumerable<int> teamIds, string tag, string title, string body, CancellationToken ct)
        {
            if (_credential == null)
            {
                return;
            }
            var message = new
            {
                condition = string.Join(" || ", teamIds.Select(id => $"'team-{id}' in topics")),
                notification = new { title, body },
                android = new { priority = "HIGH", ttl = "10800s", notification = new { channel_id = CHANNEL, tag } }
            };
            var request = new HttpRequestMessage(HttpMethod.Post, $"https://fcm.googleapis.com/v1/projects/{_credential.ProjectId}/messages:send")
            {
                Content = JsonContent.Create(new { message })
            };
            string token = await _credential.GetAccessTokenForRequestAsync(cancellationToken: ct);
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
            var response = await _http.SendAsync(request, ct);
            if (!response.IsSuccessStatusCode)
            {
                _logger.LogError("Firebase refused the message {Tag}: {Status} {Error}", tag, response.StatusCode, await response.Content.ReadAsStringAsync(ct));
            }
        }
    }
}
