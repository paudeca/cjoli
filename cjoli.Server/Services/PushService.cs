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
        public const string GOALS = "goals";
        public const string QUIET_GOALS = "goals-quiet"; // silent

        // what a phone can follow about a team
        public const string TEAM_TOPIC = "team";
        public const string GOALS_TOPIC = "goals";
        public static string GetReminderTopic(int minutes) => $"soon{minutes}";

        private const int MAX_TOPICS = 5; // in one Firebase condition

        public const string PHOTO = "Nouvelle photo";
        public const string START = "Le match commence";
        public const string END = "Match terminé";
        public const string FRIENDLY_END = "Match amical terminé";
        public const string SOON_20 = "Match dans 20 min";
        public const string SOON_45 = "Match dans 45 min";
        public const string MOVED = "Nouvel horaire";
        public const string ALL_MOVED = "Nouveaux horaires"; // also the next matches of the team
        public const string GOAL = "But !";
        public const string OTHER_GOAL = "But de l'adversaire";
        public const string CORRECTED = "Score corrigé";

        // the languages of the mobile app
        private static readonly Dictionary<string, Dictionary<string, string>> TEXTS = new()
        {
            ["fr"] = [],
            ["cs"] = new() { [PHOTO] = "Nová fotka", [START] = "Zápas začíná", [END] = "Konec zápasu", [FRIENDLY_END] = "Přátelský zápas skončil",
                [SOON_20] = "Zápas za 20 min", [SOON_45] = "Zápas za 45 min", [MOVED] = "Nový čas", [ALL_MOVED] = "Nové časy", [GOAL] = "Gól!", [OTHER_GOAL] = "Gól soupeře", [CORRECTED] = "Skóre opraveno" },
            ["de"] = new() { [PHOTO] = "Neues Foto", [START] = "Das Spiel beginnt", [END] = "Spiel beendet", [FRIENDLY_END] = "Freundschaftsspiel beendet",
                [SOON_20] = "Spiel in 20 Min.", [SOON_45] = "Spiel in 45 Min.", [MOVED] = "Neue Zeit", [ALL_MOVED] = "Neue Zeiten", [GOAL] = "Tor!", [OTHER_GOAL] = "Tor des Gegners", [CORRECTED] = "Ergebnis korrigiert" },
            ["en"] = new() { [PHOTO] = "New photo", [START] = "The match starts", [END] = "Match finished", [FRIENDLY_END] = "Friendly match finished",
                [SOON_20] = "Match in 20 min", [SOON_45] = "Match in 45 min", [MOVED] = "New time", [ALL_MOVED] = "New times", [GOAL] = "Goal!", [OTHER_GOAL] = "Goal of the opponent", [CORRECTED] = "Score corrected" },
            ["es"] = new() { [PHOTO] = "Nueva foto", [START] = "Empieza el partido", [END] = "Partido terminado", [FRIENDLY_END] = "Partido amistoso terminado",
                [SOON_20] = "Partido en 20 min", [SOON_45] = "Partido en 45 min", [MOVED] = "Nuevo horario", [ALL_MOVED] = "Nuevos horarios", [GOAL] = "¡Gol!", [OTHER_GOAL] = "Gol del rival", [CORRECTED] = "Resultado corregido" },
            ["fi"] = new() { [PHOTO] = "Uusi kuva", [START] = "Ottelu alkaa", [END] = "Ottelu päättyi", [FRIENDLY_END] = "Ystävyysottelu päättyi",
                [SOON_20] = "Ottelu 20 min kuluttua", [SOON_45] = "Ottelu 45 min kuluttua", [MOVED] = "Uusi aika", [ALL_MOVED] = "Uudet ajat", [GOAL] = "Maali!", [OTHER_GOAL] = "Vastustajan maali", [CORRECTED] = "Tulos korjattu" },
            ["nl"] = new() { [PHOTO] = "Nieuwe foto", [START] = "De wedstrijd begint", [END] = "Wedstrijd afgelopen", [FRIENDLY_END] = "Vriendschappelijke wedstrijd afgelopen",
                [SOON_20] = "Wedstrijd over 20 min", [SOON_45] = "Wedstrijd over 45 min", [MOVED] = "Nieuwe tijd", [ALL_MOVED] = "Nieuwe tijden", [GOAL] = "Doelpunt!", [OTHER_GOAL] = "Doelpunt van de tegenstander", [CORRECTED] = "Score gecorrigeerd" },
            ["pt"] = new() { [PHOTO] = "Nova foto", [START] = "O jogo começa", [END] = "Jogo terminado", [FRIENDLY_END] = "Jogo amigável terminado",
                [SOON_20] = "Jogo dentro de 20 min", [SOON_45] = "Jogo dentro de 45 min", [MOVED] = "Novo horário", [ALL_MOVED] = "Novos horários", [GOAL] = "Golo!", [OTHER_GOAL] = "Golo do adversário", [CORRECTED] = "Resultado corrigido" },
        };
        public static readonly IEnumerable<string> LANGUAGES = TEXTS.Keys;

        // the French text is the key, alone or before " · "
        public static string Translate(string text, string language)
        {
            string key = text.Split(" · ")[0];
            return TEXTS[language].TryGetValue(key, out var value) ? value + text[key.Length..] : text;
        }

        // the first versions of the app, in French, only know team-1
        public static string GetTopic(int teamId, string language, string topic = TEAM_TOPIC) => language == "fr" ? $"{topic}-{teamId}" : $"{topic}-{teamId}-{language}";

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

        // a new message with the same tag replaces the old one on the phone. path: the page opened by a tap.
        // exceptTeamId: not to the phones which also follow this team. seconds: useless later, for a phone without network
        public virtual async Task Send(IEnumerable<int> teamIds, string tag, string title, string body, string path, CancellationToken ct, string channel = MATCHES,
            string topic = TEAM_TOPIC, int? exceptTeamId = null, int seconds = 10800)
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
                        SendMessage(_credential, GetCondition(ids, lang, topic, exceptTeamId), tag, Translate(title, lang), Translate(body, lang), path, channel, seconds, ct)));
                }
            }
            catch (Exception ex)
            {
                // sent in the background: nobody else sees the error
                _logger.LogError(ex, "Message {Tag} not sent", tag);
            }
        }

        public static string GetCondition(IEnumerable<int> teamIds, string language, string topic, int? exceptTeamId)
        {
            string Has(int id) => $"'{GetTopic(id, language, topic)}' in topics";
            string condition = string.Join(" || ", teamIds.Select(Has));
            return exceptTeamId == null ? condition : $"({condition}) && !({Has(exceptTeamId.Value)})";
        }

        private async Task SendMessage(ServiceAccountCredential credential, string condition, string tag, string title, string body, string path, string channel, int seconds, CancellationToken ct)
        {
            var message = new
            {
                condition,
                notification = new { title, body },
                // tag: also read here by the app when it is open
                data = new { path, tag },
                // collapse_key: a phone back on the network only gets the last score
                android = new { priority = "HIGH", ttl = $"{seconds}s", collapse_key = tag, notification = new { channel_id = channel, tag } }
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
