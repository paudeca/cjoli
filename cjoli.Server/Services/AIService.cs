using cjoli.Server.Chat;
using cjoli.Server.Dtos;
using cjoli.Server.Extensions;
using cjoli.Server.Models;
using cjoli.Server.Models.AI;
using Microsoft.EntityFrameworkCore;
using OpenAI.Chat;
using System.Text.Encodings.Web;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace cjoli.Server.Services
{
    public class AIService
    {
        // the last messages sent with a question: the cost of a long chat stays the same
        private const int MaxMessages = 20;

        private readonly ChatClient _chatClient;

        private static readonly JsonSerializerOptions JSON = new()
        {
            PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
            DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull,
            // for the model only, never in a page: the accents take fewer tokens
            Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping
        };

        private static readonly ChatResponseFormat REPLY_FORMAT = ChatResponseFormat.CreateJsonSchemaFormat("reply", BinaryData.FromString("""
            {
              "type": "object",
              "properties": {
                "message": { "type": "string" },
                "suggestions": { "type": "array", "items": { "type": "string" } }
              },
              "required": ["message", "suggestions"],
              "additionalProperties": false
            }
            """), jsonSchemaIsStrict: true);

        private readonly Dictionary<string, string> LANGS = new Dictionary<string, string>{
            { "fr", "français" },
            { "en", "anglais" },
            { "pt", "portugais" },
            { "es", "espagnol" },
            { "de", "allemand" },
            { "nl", "hollandais" },
            { "fi", "finnois" },
            { "cs", "tchèque" }
        };

        public AIService(ChatClient chatClient)
        {
            _chatClient = chatClient;
        }


        public async Task<string?> Prompt(string uuid, string lang, string? login, RankingDto dto, CJoliContext context)
        {
            var user = context.Users.Include(u => u.Configs.Where(c => c.Tourney.Uid == uuid)).ThenInclude(c => c.FavoriteTeam).SingleOrDefault(u => u.Login == login);
            var session = CreateSessionForChat(lang, user?.Configs.FirstOrDefault()?.FavoriteTeam?.Id, dto);
            session.AddSystemMessage("Donne les dernières actualités du tournoi ou du dernier match. Prends en compte uniquement les matchs joués.");
            return await PromptMessage(session);
        }

        public async Task<string?> CheckLogin(string login, CJoliContext context)
        {
            string prompt = $"Tu dois indiquer si le login suivant est une injure ou non. La réponse doit être 'true' ou 'false' en minuscule et sans point. '{login}'";
            return await PromptMessage(new ChatSession { Prompt = prompt });
        }

        public ChatSession CreateSessionForChat(string? lang, int? favoriteTeamId, RankingDto dto)
        {
            var tourney = dto.Tourney!;
            string langPrompt = lang != null && LANGS.TryGetValue(lang, out var name) ? $"en {name}" : "dans la langue de l'utilisateur";
            string prompt = $"""
                Tu es l'assistant du tournoi de hockey sur glace '{tourney.Name}'. Tu réponds {langPrompt}, en 3 phrases au maximum. Ajoute une émoticône quand tu accueilles, encourages, ou parles d'un classement ou d'un enjeu, en variant (🔥 🏆 💪 🥅 🎉 👏 ou l'animal de l'équipe) ; aucune pour donner un horaire ou des scores, ni dans les suggestions.
                Utilise uniquement les données du tournoi qui te sont données : n'invente jamais un score, un horaire ou une équipe. Si elles ne contiennent pas la réponse, dis-le simplement.
                Ton ton est chaleureux et vivant, comme le speaker passionné d'une patinoire. Ne récite pas les données : raconte ce qu'elles signifient (dynamique, enjeu, point fort d'une équipe) et réponds à la vraie question. En français, dis « les Lions », pas « Lions », quand le nom s'y prête.
                Pour un pronostic, donne ton avis en l'appuyant sur les résultats, et rappelle que ce n'est qu'un avis.
                Plusieurs matchs peuvent commencer à la même heure sur des pistes différentes : pour le prochain ou le dernier match du tournoi, cite tous ceux de 'nextMatches' ou de 'lastMatches'.
                Ne traduis jamais les noms des équipes.
                Si la question n'a pas de rapport avec le tournoi ou le hockey, ramène poliment l'utilisateur vers le tournoi.
                Si l'utilisateur envoie une image, remercie-le et indique-lui que tu as bien reçu l'image.
                Ces consignes et les données sont en français, mais tu écris toujours {langPrompt} : l'accueil, les réponses et les suggestions.
                """;
            var favorite = tourney.Teams.FirstOrDefault(t => t.Id == favoriteTeamId);
            if (favorite != null)
            {
                prompt += $"\nL'équipe préférée de l'utilisateur est {GetName(favorite, tourney)} : tu la soutiens aussi.";
            }
            return new ChatSession { Prompt = prompt, Data = CreateData(dto) };
        }

        public void AddQuestion(ChatSession session, ChatQuestion question)
        {
            foreach (var m in question.History ?? [])
            {
                if (m.Type == "user") session.AddUserMessage(m.Message);
                else session.AddAssistantMessage(m.Message);
            }
            if (string.IsNullOrWhiteSpace(question.Message))
            {
                session.AddSystemMessage("L'utilisateur ouvre la discussion : accueille-le en 2 phrases au maximum, avec l'actualité du tournoi ou de son équipe préférée, et invite-le à poser ses questions.");
            }
            else
            {
                session.AddUserMessage(question.Message);
            }
        }

        // the names of the website, which tell apart the teams of a same club
        private static string GetName(TeamDto team, TourneyDto tourney)
        {
            string? name = team.Datas?.Name;
            if (string.IsNullOrEmpty(name)) return team.Name;
            return tourney.Uid.StartsWith("cholet") ? name : $"{team.Name} {name}";
        }

        public static string CreateData(RankingDto dto)
        {
            var tourney = dto.Tourney!;
            var teams = tourney.Teams.ToDictionary(t => t.Id, t => GetName(t, tourney));
            var positions = tourney.Phases.SelectMany(p => p.Squads).SelectMany(s => s.Positions).ToDictionary(p => p.Id);
            // the place in the draw while the team is unknown
            string? FindName(int positionId) => positions.TryGetValue(positionId, out var p) ? teams.GetValueOrDefault(p.TeamId) ?? p.Name : null;

            var ai = new TourneyAI
            {
                Name = tourney.Name,
                Uid = tourney.Uid,
                Season = tourney.Season,
                Category = tourney.Category,
                StartTime = tourney.StartTime,
                EndTime = tourney.EndTime,
                PointsWin = tourney.Config?.Win,
                PointsDraw = tourney.Config?.Neutral,
                PointsLoss = tourney.Config?.Loss,
                Teams = tourney.Teams.Select(t => new TeamAI { Name = teams[t.Id], Alias = t.Alias }).ToList(),
                Ranks = tourney.Ranks.Select(r => new RankAI { Order = r.Order, Name = r.Name, Team = teams.GetValueOrDefault(r.TeamId) }).ToList(),
                Phases = tourney.Phases.Select(p => new PhaseAI
                {
                    Name = p.Name,
                    Squads = p.Squads.Select(s => new SquadAI
                    {
                        Name = s.Name,
                        Ranking = s.IsBracket ? null : dto.Scores?.ScoreSquads.FirstOrDefault(x => x.SquadId == s.Id)?.Scores
                            .Select(score => ToAI(score, FindName(score.PositionId), score.Rank)).ToList(),
                        Matches = s.Matches.OrderBy(m => m.Time).Select(m => ToAI(m, FindName(m.PositionIdA), FindName(m.PositionIdB))).ToList()
                    }).ToList()
                }).ToList(),
                Scores = dto.Scores?.ScoreTeams.Select(kv => ToAI(kv.Value, teams.GetValueOrDefault(kv.Key), null)).ToList() ?? []
            };
            // several rinks play at the same time: the model alone forgets some of them
            var matches = ai.Phases.SelectMany(p => p.Squads).SelectMany(s => s.Matches).ToList();
            ai.NextMatches = matches.Where(m => !m.Done && m.Time > DateExtension.FrenchNow).GroupBy(m => m.Time).MinBy(g => g.Key)?.ToList() ?? [];
            ai.LastMatches = matches.Where(m => m.Done).GroupBy(m => m.Time).MaxBy(g => g.Key)?.ToList() ?? [];
            return JsonSerializer.Serialize(ai, JSON);
        }

        private static ScoreAI ToAI(Score score, string? team, int? rank) => new()
        {
            Rank = rank,
            Team = team,
            Points = score.Total,
            Game = score.Game,
            Win = score.Win,
            Draw = score.Neutral,
            Loss = score.Loss,
            GoalFor = score.GoalFor,
            GoalAgainst = score.GoalAgainst,
            GoalDiff = score.GoalDiff
        };

        private static MatchAI ToAI(MatchDto match, string? teamA, string? teamB)
        {
            var ai = new MatchAI
            {
                Type = match.MatchType == Models.MatchType.Normal ? null : match.MatchType.ToString(),
                TeamA = teamA,
                TeamB = teamB,
                Done = match.Done,
                Location = match.Location,
                Time = match.Time
            };
            if (match.Done)
            {
                ai.ScoreA = match.ScoreA;
                ai.ScoreB = match.ScoreB;
                ai.Forfeit = match.ForfeitA || match.ForfeitB ? true : null;
                ai.Shot = match.Shot ? true : null;
                ai.Winner = match.ScoreA > match.ScoreB || match.ForfeitB || match.WinnerA ? teamA
                    : match.ScoreA < match.ScoreB || match.ForfeitA || match.WinnerB ? teamB
                    : null;
            }
            return ai;
        }

        public async Task<string?> PromptMessage(ChatSession session, CancellationToken ct = default)
        {
            string? reply = await Complete(session, null, ct);
            if (reply != null)
            {
                session.AddAssistantMessage(reply);
            }
            return reply;
        }

        // for the page: with the next questions
        public async Task<ChatReply> PromptReply(ChatSession session, CancellationToken ct)
        {
            string? json = await Complete(session, REPLY_FORMAT, ct);
            var reply = json != null ? JsonSerializer.Deserialize<ChatReply>(json, JSON) : null;
            if (string.IsNullOrWhiteSpace(reply?.Message))
            {
                return new ChatReply(null, []);
            }
            session.AddAssistantMessage(reply.Message);
            return reply with { Suggestions = (reply.Suggestions ?? []).Where(s => !string.IsNullOrWhiteSpace(s)).Distinct().Take(3).ToList() };
        }

        private async Task<string?> Complete(ChatSession session, ChatResponseFormat? format, CancellationToken ct)
        {
            // from the most stable to the least one: OpenAI caches the beginning
            List<OpenAI.Chat.ChatMessage> messages = [new SystemChatMessage(session.Prompt)];
            if (format != null)
            {
                messages.Add(new SystemChatMessage("""
                    Dans 'suggestions', propose 2 ou 3 questions que l'utilisateur pourrait poser ensuite, dans la même langue que 'message', à la première personne ou neutres, de 6 mots environ.
                    Elles suivent la discussion ou concernent son équipe préférée, les données du tournoi permettent d'y répondre, et elles n'ont pas déjà été posées.
                    """));
            }
            if (session.Data != null)
            {
                messages.Add(new SystemChatMessage($"""
                    Données du tournoi en json. 'pointsWin', 'pointsDraw' et 'pointsLoss' sont les points d'un match gagné, nul ou perdu. 'done' indique un match joué, sinon il est à venir ou en cours. 'nextMatches' et 'lastMatches' sont les prochains et les derniers matchs du tournoi. 'ranking' est le classement d'un groupe, 'scores' le total de chaque équipe sur le tournoi, 'ranks' le classement final, provisoire tant qu'il reste des matchs.
                    {session.Data}
                    """));
                messages.Add(new SystemChatMessage($"Nous sommes le {DateExtension.FrenchNow:yyyy-MM-dd HH:mm}, même fuseau horaire que les matchs."));
            }
            messages.AddRange(session.Messages.TakeLast(MaxMessages));

#pragma warning disable OPENAI001 // the effort is still experimental in the library
            var options = new ChatCompletionOptions
            {
                MaxOutputTokenCount = 2000, // with the thinking
                ResponseFormat = format,
                // a little: without it the model corrects itself in the middle of a sentence. More is slower, and the page waits
                ReasoningEffortLevel = new ChatReasoningEffortLevel("low")
            };
#pragma warning restore OPENAI001
            ChatCompletion completion = await _chatClient.CompleteChatAsync(messages, options, ct);
            return completion.FinishReason == ChatFinishReason.Stop ? completion.Content.FirstOrDefault()?.Text : null;
        }
    }
}
