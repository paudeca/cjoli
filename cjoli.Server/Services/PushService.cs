using Google.Apis.Auth.OAuth2;
using System.Net.Http.Headers;

namespace cjoli.Server.Services
{
    // notifies the phones by Firebase. They subscribe themselves to the topic of their team in their language: we keep nothing about them
    public class PushService
    {
        // created by the mobile app
        private const string MATCHES = "matches";
        public const string PHOTOS = "photos"; // silent

        private const int MAX_TOPICS = 5; // in one Firebase condition

        public const string PHOTO = "Nouvelle photo";
        public const string START = "Le match commence";
        public const string END = "Match terminé";
        public const string FRIENDLY_END = "Match amical terminé";

        // the languages of the mobile app
        private static readonly Dictionary<string, Dictionary<string, string>> TEXTS = new()
        {
            ["fr"] = [],
            ["cs"] = new() { [PHOTO] = "Nová fotka", [START] = "Zápas začíná", [END] = "Konec zápasu", [FRIENDLY_END] = "Přátelský zápas skončil" },
            ["de"] = new() { [PHOTO] = "Neues Foto", [START] = "Das Spiel beginnt", [END] = "Spiel beendet", [FRIENDLY_END] = "Freundschaftsspiel beendet" },
            ["en"] = new() { [PHOTO] = "New photo", [START] = "The match starts", [END] = "Match finished", [FRIENDLY_END] = "Friendly match finished" },
            ["es"] = new() { [PHOTO] = "Nueva foto", [START] = "Empieza el partido", [END] = "Partido terminado", [FRIENDLY_END] = "Partido amistoso terminado" },
            ["fi"] = new() { [PHOTO] = "Uusi kuva", [START] = "Ottelu alkaa", [END] = "Ottelu päättyi", [FRIENDLY_END] = "Ystävyysottelu päättyi" },
            ["nl"] = new() { [PHOTO] = "Nieuwe foto", [START] = "De wedstrijd begint", [END] = "Wedstrijd afgelopen", [FRIENDLY_END] = "Vriendschappelijke wedstrijd afgelopen" },
            ["pt"] = new() { [PHOTO] = "Nova foto", [START] = "O jogo começa", [END] = "Jogo terminado", [FRIENDLY_END] = "Jogo amigável terminado" },
        };
        public static readonly IEnumerable<string> LANGUAGES = TEXTS.Keys;

        // the French text is the key, alone or before " · "
        public static string Translate(string text, string language)
        {
            string key = text.Split(" · ")[0];
            return TEXTS[language].TryGetValue(key, out var value) ? value + text[key.Length..] : text;
        }

        // the first versions of the app, in French, only know team-1
        public static string GetTopic(int teamId, string language) => language == "fr" ? $"team-{teamId}" : $"team-{teamId}-{language}";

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
                    await Task.WhenAll(LANGUAGES.Select(lang =>
                        SendToTopics(_credential, ids.Select(id => GetTopic(id, lang)), tag, Translate(title, lang), Translate(body, lang), path, channel, ct)));
                }
            }
            catch (Exception ex)
            {
                // sent in the background: nobody else sees the error
                _logger.LogError(ex, "Message {Tag} not sent", tag);
            }
        }

        private async Task SendToTopics(ServiceAccountCredential credential, IEnumerable<string> topics, string tag, string title, string body, string path, string channel, CancellationToken ct)
        {
            var message = new
            {
                condition = string.Join(" || ", topics.Select(topic => $"'{topic}' in topics")),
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
