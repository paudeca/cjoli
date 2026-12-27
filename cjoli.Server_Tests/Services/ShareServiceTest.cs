using cjoli.Server.Dtos;
using cjoli.Server.Exceptions;
using cjoli.Server.Extensions;
using cjoli.Server.Models;
using cjoli.Server.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;

namespace cjoli.Server_Tests.Services
{
    [Collection("CJoli")]
    public class ShareServiceTest : AbstractTest, IDisposable
    {
        private readonly ShareService _service;
        private readonly CJoliService _cjoliService;
        private readonly IDbContextTransaction _transaction;
        private readonly CancellationToken _ct = CancellationToken.None;

        public ShareServiceTest(ShareService service, CJoliService cjoliService, CJoliContext context) : base(context)
        {
            _service = service;
            _cjoliService = cjoliService;
            _transaction = context.Database.BeginTransaction();
        }

        public void Dispose()
        {
            _transaction.Rollback();
            _transaction.Dispose();
        }

        // started: minutes since the start of the match
        private (Tourney, Match, Team, Team) CreateStarted(int started = 30)
        {
            var tourney = CreateTourney();
            tourney.MatchDuration = 20;
            tourney.EndTime = DateExtension.FrenchNow;
            var match = Match(tourney);
            match.Time = DateExtension.FrenchNow.AddMinutes(-started);
            _context.SaveChanges();
            _cjoliService.RefreshRanking(tourney.Uid);
            return (tourney, match, Team("team1", tourney), Team("team2", tourney));
        }

        private Task Propose(Tourney tourney, Team team, Match match, int scoreA, int scoreB) =>
            _service.ProposeScore(tourney.Uid, team.Id, match.Id, new ScoreEntryDto() { ScoreA = scoreA, ScoreB = scoreB }, _context, _ct);

        // as if the scores had been given earlier
        private async Task Wait(Match match, int minutes)
        {
            foreach (var entry in match.ScoreEntries) entry.Time = entry.Time.AddMinutes(-minutes);
            await _context.SaveChangesAsync();
            await _service.ValidateScores(_context, _ct);
        }

        [Fact]
        public async Task ProposeScore_Agreed()
        {
            var (tourney, match, team1, team2) = CreateStarted();
            await Propose(tourney, team1, match, 2, 1);
            Assert.False(match.Done);
            var dto = (await _cjoliService.CreateRanking(tourney.Uid, null, false, _context, _ct)).Tourney!.Phases[0].Squads![0].Matches!.Single(m => m.Id == match.Id);
            Assert.Equal(ScoreEntrySource.TeamA, Assert.Single(dto.ScoreEntries).Source);
            Assert.NotNull(dto.ScoreValidationTime);

            await Propose(tourney, team2, match, 2, 1);
            Assert.True(match.Done);
            Assert.Equal((2, 1), (match.ScoreA, match.ScoreB));
            Assert.Equal(ScoreEntrySource.Auto, match.ScoreEntries.Last().Source);
            await Assert.ThrowsAsync<AlreadyException>(() => Propose(tourney, team1, match, 3, 1));
        }

        [Fact]
        public async Task ProposeScore_DisputeThenFixed()
        {
            var (tourney, match, team1, team2) = CreateStarted();
            await Propose(tourney, team1, match, 2, 1);
            await Propose(tourney, team2, match, 2, 2);
            await Wait(match, 60);
            Assert.False(match.Done);
            Assert.False(_service.HasWaitingScores);

            await Propose(tourney, team1, match, 2, 2);
            Assert.True(match.Done);
            Assert.Equal((2, 2), (match.ScoreA, match.ScoreB));
        }

        [Theory]
        // started, minutes since the score, final phase, expected
        [InlineData(60, 9, false, false)]
        [InlineData(60, 11, false, true)]
        // 20 minutes of match and 10 to answer
        [InlineData(29, 20, false, false)]
        [InlineData(31, 20, false, true)]
        [InlineData(60, 30, true, false)]
        public async Task ValidateScores_OneTeam(int started, int minutes, bool isFinalPhase, bool expected)
        {
            var (tourney, match, team1, _) = CreateStarted(started);
            match.Shot = isFinalPhase;
            await Propose(tourney, team1, match, 2, 1);
            await Wait(match, minutes);
            Assert.Equal(expected, match.Done);
            Assert.Equal(!expected && !isFinalPhase, _service.HasWaitingScores);
        }

        [Fact]
        public async Task ProposeScore_Refused()
        {
            var (tourney, match, team1, _) = CreateStarted(-5);
            await Assert.ThrowsAsync<IllegalArgumentException>(() => Propose(tourney, team1, match, 2, 1));
            var other = CreateTeam("team3", tourney);
            _cjoliService.RefreshRanking(tourney.Uid);
            await Assert.ThrowsAsync<NotFoundException>(() => Propose(tourney, other, match, 2, 1));
        }

        [Fact]
        public async Task Table_SaveAndClear()
        {
            var (tourney, match, team1, _) = CreateStarted();
            await Propose(tourney, team1, match, 2, 1);
            var dto = new MatchDto() { Id = match.Id, ScoreA = 4, ScoreB = 3 };
            await _cjoliService.SaveMatch(dto, null, tourney.Uid, _context, _ct, ScoreEntrySource.Table);
            Assert.True(match.Done);
            Assert.Equal(4, match.ScoreA);

            await _cjoliService.ClearMatch(dto, null, tourney.Uid, _context, _ct, ScoreEntrySource.Table);
            Assert.False(match.Done);
            // the old score of the team does not come back
            Assert.Empty(match.TeamEntries);
            await Wait(match, 60);
            Assert.False(match.Done);
        }

        [Fact]
        public async Task SaveMatch_OtherTourney()
        {
            var (_, match, _, _) = CreateStarted();
            var dto = new MatchDto() { Id = match.Id, ScoreA = 4 };
            await Assert.ThrowsAsync<NotFoundException>(() => _cjoliService.SaveMatch(dto, null, "other", _context, _ct, ScoreEntrySource.Table));
            await Assert.ThrowsAsync<NotFoundException>(() => _cjoliService.UpdateMatch(dto, null, "other", _context, _ct, ScoreEntrySource.Table));
            await Assert.ThrowsAsync<NotFoundException>(() => _cjoliService.ClearMatch(dto, null, "other", _context, _ct, ScoreEntrySource.Table));
        }

        [Fact]
        public async Task Links()
        {
            var (tourney, _, team1, _) = CreateStarted();
            await _service.CreateLink(tourney.Uid, null, _context, _ct);
            await _service.CreateLink(tourney.Uid, team1.Id, _context, _ct);
            var links = await _service.ListLinks(tourney.Uid, _context, _ct);
            var old = links.Single(l => l.TeamId == team1.Id);
            string[] tokens = links.Select(l => l.Token).ToArray();
            Assert.Equal(["TABLE_uid", $"TEAM_uid_{team1.Id}"], (await _service.GetRoles(tokens, _context, _ct)).Order());

            // a new link replaces the old one, of this team only
            await _service.CreateLink(tourney.Uid, team1.Id, _context, _ct);
            Assert.Equal(["TABLE_uid"], await _service.GetRoles(tokens, _context, _ct));
            Assert.Equal(2, (await _service.ListLinks(tourney.Uid, _context, _ct)).Count);

            await _service.RemoveLink(tourney.Uid, links.Single(l => l.TeamId == null).Id, _context, _ct);
            Assert.Empty(await _service.GetRoles(tokens, _context, _ct));

            tokens = (await _service.ListLinks(tourney.Uid, _context, _ct)).Select(l => l.Token).ToArray();
            Assert.Single(await _service.GetRoles(tokens, _context, _ct));
            tourney.EndTime = DateExtension.FrenchNow.AddDays(-1);
            _context.SaveChanges();
            Assert.Empty(await _service.GetRoles(tokens, _context, _ct));
        }

        [Fact]
        public async Task SaveOwnPlayer()
        {
            var (tourney, _, team1, team2) = CreateStarted();
            await _service.SaveOwnPlayer(tourney.Uid, team1.Id, new TeamPlayerDto() { Name = "Paul", Number = 9 }, _context, _ct);
            var player = await _context.TeamPlayer.Include(p => p.TourneyPlayers).SingleAsync(p => p.Team.Id == team1.Id);

            await _service.SaveOwnPlayer(tourney.Uid, team1.Id, new TeamPlayerDto() { Id = player.Id, Name = "Other", Number = 5, TourneyNumber = 7, IsAbsent = true }, _context, _ct);
            Assert.Equal("Paul", player.Player.Name);
            Assert.Equal(9, player.Number);
            Assert.Equal(7, player.TourneyPlayers.Single().Number);
            Assert.True(player.TourneyPlayers.Single().IsAbsent);

            await Assert.ThrowsAsync<NotFoundException>(() => _service.SaveOwnPlayer(tourney.Uid, team2.Id, new TeamPlayerDto() { Id = player.Id }, _context, _ct));
            // no player of another team: the list is only for the admins
            await Assert.ThrowsAsync<IllegalArgumentException>(() => _service.SaveOwnPlayer(tourney.Uid, team2.Id, new TeamPlayerDto() { PlayerId = player.Player.Id, Number = 3 }, _context, _ct));
        }
    }
}
