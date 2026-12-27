using cjoli.Server.Dtos;
using cjoli.Server.Exceptions;
using cjoli.Server.Extensions;
using cjoli.Server.Models;
using Microsoft.EntityFrameworkCore;
using System.Security.Cryptography;

namespace cjoli.Server.Services
{
    // temporary links, and the scores given by the teams
    public class ShareService
    {
        private const int MAX_TOKENS = 20;

        private readonly CJoliService _cjoliService;
        private readonly ILogger<ShareService> _logger;

        // true at first: scores can be waiting since before the restart
        private volatile bool _hasWaitingScores = true;
        public bool HasWaitingScores => _hasWaitingScores;

        public ShareService(CJoliService cjoliService, ILogger<ShareService> logger)
        {
            _cjoliService = cjoliService;
            _logger = logger;
        }

        public async Task<List<string>> GetRoles(string[] tokens, CJoliContext context, CancellationToken ct)
        {
            var asked = tokens.Take(MAX_TOKENS).ToList();
            var today = DateExtension.FrenchNow.Date;
            var links = await context.ShareLink
                // Tournify overwrites the scores
                .Where(l => asked.Contains(l.Token) && l.Tourney.EndTime >= today && string.IsNullOrEmpty(l.Tourney.Tournify))
                .Select(l => new { l.Tourney.Uid, TeamId = l.Team != null ? l.Team.Id : 0 })
                .ToListAsync(ct);
            return links.Select(l => l.TeamId == 0 ? UserExtension.TableRole(l.Uid) : UserExtension.TeamRole(l.Uid, l.TeamId)).ToList();
        }

        public async Task<List<ShareLinkDto>> ListLinks(string uuid, CJoliContext context, CancellationToken ct)
        {
            return await context.ShareLink.Where(l => l.Tourney.Uid == uuid)
                .Select(l => new ShareLinkDto() { Id = l.Id, Token = l.Token, TeamId = l.Team != null ? l.Team.Id : null })
                .ToListAsync(ct);
        }

        // replaces the previous link, which stops working
        public async Task CreateLink(string uuid, int? teamId, CJoliContext context, CancellationToken ct)
        {
            Tourney? tourney = await context.Tourneys.Include(t => t.Teams).SingleOrDefaultAsync(t => t.Uid == uuid, ct);
            if (tourney == null)
            {
                throw new NotFoundException("Tourney", uuid);
            }
            if (!string.IsNullOrEmpty(tourney.Tournify))
            {
                throw new IllegalArgumentException("Tournify");
            }
            Team? team = teamId == null ? null : tourney.Teams.SingleOrDefault(t => t.Id == teamId) ?? throw new NotFoundException("Team", teamId.Value);
            context.RemoveRange(await context.ShareLink.Where(l => l.Tourney.Uid == uuid && (teamId == null ? l.Team == null : l.Team!.Id == teamId)).ToListAsync(ct));
            context.ShareLink.Add(new ShareLink() { Tourney = tourney, Team = team, Token = Convert.ToHexString(RandomNumberGenerator.GetBytes(16)) });
            await context.SaveChangesAsync(ct);
        }

        public async Task RemoveLink(string uuid, int id, CJoliContext context, CancellationToken ct)
        {
            context.RemoveRange(await context.ShareLink.Where(l => l.Id == id && l.Tourney.Uid == uuid).ToListAsync(ct));
            await context.SaveChangesAsync(ct);
        }

        // the name, the usual number and the end date are shared with the other tourneys: only the admins change them
        public async Task SaveOwnPlayer(string uuid, int teamId, TeamPlayerDto dto, CJoliContext context, CancellationToken ct)
        {
            if (dto.Id == 0)
            {
                dto.PlayerId = 0;
                dto.EndDate = null;
            }
            else
            {
                var current = await context.TeamPlayer.Where(p => p.Id == dto.Id && p.Team.Id == teamId)
                    .Select(p => new { p.Player.Name, p.Number, p.EndDate }).SingleOrDefaultAsync(ct)
                    ?? throw new NotFoundException("TeamPlayer", dto.Id);
                dto.Name = current.Name;
                dto.Number = current.Number;
                dto.EndDate = current.EndDate;
            }
            await _cjoliService.SaveTeamPlayer(uuid, teamId, dto, context, ct);
        }

        public async Task ProposeScore(string uuid, int teamId, int matchId, ScoreEntryDto dto, CJoliContext context, CancellationToken ct)
        {
            // the ranking knows the teams of the final phases
            var ranking = await _cjoliService.CreateRanking(uuid, null, false, context, ct);
            var matchDto = ranking.Tourney!.Phases.SelectMany(p => p.Squads).SelectMany(s => s.Matches)
                .SingleOrDefault(m => m.Id == matchId && (m.TeamIdA == teamId || m.TeamIdB == teamId))
                ?? throw new NotFoundException("Match", matchId);
            Match match = await context.Match
                .Include(m => m.ScoreEntries.Where(e => !e.IsCancelled))
                .Include(m => m.Squad).ThenInclude(s => s!.Phase).ThenInclude(p => p.Tourney)
                .SingleAsync(m => m.Id == matchId, ct);
            var now = DateExtension.FrenchNow;
            if (match.Done)
            {
                throw new AlreadyException($"Match {matchId} is done");
            }
            if (match.Time > now)
            {
                throw new IllegalArgumentException("Time");
            }
            if (match.Shot && dto.ScoreA == dto.ScoreB)
            {
                throw new IllegalArgumentException("Score");
            }
            match.ScoreEntries.Add(new ScoreEntry()
            {
                Match = match,
                Source = matchDto.TeamIdA == teamId ? ScoreEntrySource.TeamA : ScoreEntrySource.TeamB,
                ScoreA = dto.ScoreA,
                ScoreB = dto.ScoreB,
                Time = now
            });
            await context.SaveChangesAsync(ct);
            _hasWaitingScores = true;
            if (!await ValidateScore(match, now, context, ct))
            {
                _cjoliService.RefreshRanking(uuid);
            }
        }

        private async Task<bool> ValidateScore(Match match, DateTime now, CJoliContext context, CancellationToken ct)
        {
            if (!match.HasAgreedScore && !(match.GetScoreValidationTime() <= now))
            {
                return false;
            }
            var entry = match.TeamEntries.First();
            var dto = new MatchDto() { Id = match.Id, ScoreA = entry.ScoreA, ScoreB = entry.ScoreB };
            await _cjoliService.SaveMatch(dto, null, match.Tourney!.Uid, context, ct, ScoreEntrySource.Auto);
            return true;
        }

        public async Task ValidateScores(CJoliContext context, CancellationToken ct)
        {
            // before the query: a score given meanwhile is checked at the next run
            _hasWaitingScores = false;
            var isWaiting = false;
            try
            {
                var matches = await context.Match
                    .Include(m => m.ScoreEntries.Where(e => !e.IsCancelled))
                    .Include(m => m.Squad).ThenInclude(s => s!.Phase).ThenInclude(p => p.Tourney)
                    .Where(m => !m.Done && m.ScoreEntries.Any(e => !e.IsCancelled) && string.IsNullOrEmpty(m.Squad!.Phase.Tourney.Tournify))
                    .ToListAsync(ct);
                foreach (var match in matches)
                {
                    try
                    {
                        // the disputes and the final phases wait for somebody, not for the time
                        isWaiting |= !await ValidateScore(match, DateExtension.FrenchNow, context, ct) && match.GetScoreValidationTime() != null;
                    }
                    catch (Exception e) when (e is not OperationCanceledException)
                    {
                        isWaiting = true;
                        _logger.LogError(e, "Unable to validate the score of the match {matchId}", match.Id);
                    }
                }
            }
            catch
            {
                isWaiting = true;
                throw;
            }
            finally
            {
                if (isWaiting)
                {
                    _hasWaitingScores = true;
                }
            }
        }
    }
}
