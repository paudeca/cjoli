using AutoMapper.Configuration.Annotations;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace cjoli.Server.Models
{

    public enum MatchType
    {
        Normal,
        Final,
        Semi,
        Quarter,
        Match8,
        Match16,
        Match32
    }

    public class Match : IMatch, IPenalty
    {
        [Key]
        public int Id { get; set; }
        public string? Name { get; set; }
        public bool Done { get; set; }
        public required Position PositionA { get; set; }
        public required Position PositionB { get; set; }
        public int ScoreA { get; set; }
        public int ScoreB { get; set; }
        public bool ForfeitA { get; set; }
        public bool ForfeitB { get; set; }
        public bool Shot { get; set; }
        public string? Location { get; set; }
        public DateTime Time { get; set; }
        public Squad? Squad { get; set; }
        public int PenaltyA { get; set; }
        public int PenaltyB { get; set; }
        public string? Tournify { get; set; }
        public Position? Winner { get; set; }
        public MatchType MatchType { get; set; }
        public int MatchOrder { get; set; }

        [Ignore]
        public bool WinnerA => Winner == PositionA;
        [Ignore]
        public bool WinnerB => Winner == PositionB;


        public IList<MatchEstimate> Estimates { get; set; } = new List<MatchEstimate>();
        public IList<UserMatch> UserMatches { get; set; } = new List<UserMatch>();
        public IList<MatchEvent> MatchEvents { get; set; } = new List<MatchEvent>();
        public IList<MatchResult> MatchResults { get; set; } = new List<MatchResult>();
        public IList<ScoreEntry> ScoreEntries { get; set; } = new List<ScoreEntry>();

        public static MatchType GetMatchTypeFromNum(int round)
        {
            switch (round)
            {
                case 1: return MatchType.Final;
                case 2: return MatchType.Semi;
                case 3: return MatchType.Quarter;
                case 4: return MatchType.Match8;
                case 5: return MatchType.Match16;
                case 6: return MatchType.Match32;
                default: return MatchType.Normal;
            }
        }

        public bool HasWebhook => !string.IsNullOrEmpty(Squad?.Phase.Tourney.WebhookConfig);
        [NotMapped]
        public Tourney? Tourney => Squad?.Phase?.Tourney;

        // the score that each team gives now
        [NotMapped]
        public List<ScoreEntry> TeamEntries => Done ? [] : new[] { ScoreEntrySource.TeamA, ScoreEntrySource.TeamB }
            .Select(source => ScoreEntries.Where(e => !e.IsCancelled && e.Source == source).MaxBy(e => e.Id))
            .OfType<ScoreEntry>().ToList();

        [NotMapped]
        public bool HasAgreedScore => TeamEntries is [var a, var b] && a.ScoreA == b.ScoreA && a.ScoreB == b.ScoreB;

        // when the score of only one team becomes final, null: never
        public DateTime? GetScoreValidationTime()
        {
            // a wrong score would qualify the wrong team
            bool isFinalPhase = Shot || MatchType != MatchType.Normal || Squad?.Type == SquadType.Bracket;
            if (isFinalPhase || TeamEntries is not [var entry])
            {
                return null;
            }
            var end = Time.AddMinutes(Tourney?.MatchDuration ?? 0);
            return (end > entry.Time ? end : entry.Time).AddMinutes(10);
        }
    }
}
