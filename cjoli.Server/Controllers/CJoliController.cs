using cjoli.Server.Dtos;
using cjoli.Server.Exceptions;
using cjoli.Server.Extensions;
using cjoli.Server.Models;
using cjoli.Server.Services;
using Google.Cloud.Firestore;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Serilog.Context;
using System.Security.Claims;

namespace cjoli.Server.Controllers
{

    [FirestoreData]
    public class Toto
    {
        [FirestoreProperty]
        public string? name { get; set; }
    }


    [ApiController]
    [Route("[controller]")]
    public class CJoliController : ControllerBase
    {
        private readonly CJoliService _service;
        private readonly SettingService _settingService;
        private readonly ShareService _shareService;
        private readonly AIService _aiService;
        private readonly MessageService _messageService;
        private readonly LogoService _logoService;
        private readonly CJoliContext _context;
        private readonly ILogger<CJoliController> _logger;


        public CJoliController(
            CJoliService service,
            SettingService settingService,
            ShareService shareService,
            AIService aiService,
            MessageService messageService,
            LogoService logoService,
            CJoliContext context,
            ILogger<CJoliController> logger)
        {
            _service = service;
            _settingService = settingService;
            _shareService = shareService;
            _aiService = aiService;
            _messageService = messageService;
            _logoService = logoService;
            _context = context;
            _logger = logger;
        }

        private string? GetLogin()
        {
            if (User.Identity == null || !this.User.Identity.IsAuthenticated)
            {
                return null;
            }
            return User.Claims.First(i => i.Type == ClaimTypes.NameIdentifier).Value;
        }


        private ScoreEntrySource? GetSource(string uuid) => User.IsTable(uuid) ? ScoreEntrySource.Table : null;

        // the phone numbers of the alerts are only for the administrators. A copy: the ranking stays in the cache
        private TourneyDto HideNotif(TourneyDto tourney) =>
            User.CanEditTourney(tourney.Uid) ? tourney : tourney with { WhatsappNotif = null };

        [HttpGet]
        [Route("Tourneys")]
        public async Task<List<TourneyDto>> ListTourneys(CancellationToken ct)
        {
            return await ListTourneys(0, ct);
        }

        [HttpGet]
        [Route("Tourneys/{teamId}")]
        public async Task<List<TourneyDto>> ListTourneys(int teamId, CancellationToken ct)
        {
            return (await _service.ListTourneys(teamId, _context, ct))
                .Where(t => !t.IsHidden || User.CanEditTourney(t.Uid))
                .Select(x => HideNotif(x.ToDto())).ToList();
        }


        [HttpGet]
        [Route("Teams")]
        public async Task<List<TeamDto>> ListTeams(CancellationToken ct)
        {
            return (await _service.ListTeams(_context, ct, onlyMainTeam: true)).Select(x => x.ToDto()).ToList();
        }

        [HttpGet]
        [Route("Team/{teamId}")]
        public async Task<RankingDto> GetTeam(int teamId, [FromQuery] string[]? seasons, [FromQuery] string[]? categories, CancellationToken ct)
        {
            return await _service.GetTeamScore(teamId, seasons ?? [], categories ?? [], _context, ct);
        }



        [HttpGet]
        [Route("{uuid}/Ranking")]
        public async Task<RankingDto> GetRanking(string uuid, CancellationToken ct)
        {
            string? login = GetLogin();

            var useEstimate = HttpContext.Request.Headers["CJoli-UseEstimate"];

            var ranking = await _service.CreateRanking(uuid, login, useEstimate == "true", _context, ct);
            return ranking with { Tourney = HideNotif(ranking.Tourney!) };
        }

        [HttpPost]
        [Route("{uuid}/Simulation")]
        [EnableRateLimiting("simulation")]
        [RequestSizeLimit(50_000)]
        public async Task<RankingDto> Simulate(string uuid, [FromBody] List<SimulatedScoreDto> scores, CancellationToken ct)
        {
            var ranking = await _service.SimulateRanking(uuid, GetLogin(), scores, _context, ct);
            return ranking with { Tourney = HideNotif(ranking.Tourney!) };
        }

        [HttpGet]
        [Route("{uuid}/Gallery/{page}")]
        public async Task<GalleryDto> GetGallery(string uuid, int page, [FromQuery] bool waiting, [FromQuery] bool hidden, [FromQuery] bool random, CancellationToken ct)
        {
            string? login = GetLogin();
            return await _service.CreateGallery(uuid, page, login, waiting, hidden, random, _context, ct);
        }



        [HttpGet]
        [Route("{uuid}/Export")]
        public async Task<TourneyDto> Export(string uuid, CancellationToken ct)
        {
            var tourney = await _service.GetTourney(uuid, _context, ct);
            // not visible yet, like the ranking
            if (tourney.DisplayTime > DateTime.Now && !User.CanEditTourney(tourney.Uid))
            {
                throw new NotFoundException("Tourney", uuid);
            }
            return HideNotif(tourney.ToDto());
        }

        [HttpPost]
        [Authorize("IsRootAdmin")]
        [Route("Import")]
        public string Import(TourneyDto tourneyDto, CancellationToken ct)
        {
            var tourney = _settingService.Import(tourneyDto, _context);
            return tourney.Uid;
        }

        [HttpPost]
        [Authorize("SaveMatch")]
        [Route("{uuid}/SaveMatch")]
        public async Task<ActionResult<RankingDto>> SaveMatch([FromRoute] string uuid, [FromBody] MatchDto match, CancellationToken ct)
        {
            using (LogContext.PushProperty("uid", uuid))
            {
                var login = GetLogin();
                try
                {
                    await _service.SaveMatch(match, login, uuid, _context, ct, GetSource(uuid));
                }
                catch (AlreadyException)
                {
                    return Conflict(); // too late for a forecast
                }
                _logger.LogInformationWithData("SaveMatch", match);
                return await GetRanking(uuid, ct);
            }
        }

        [HttpGet]
        [Authorize]
        [Route("{uuid}/Forecasts")]
        public async Task<List<ForecastDto>> ListForecasts([FromRoute] string uuid, CancellationToken ct)
        {
            return await _service.ListForecasts(uuid, GetLogin()!, _context, ct);
        }

        [HttpGet]
        [Route("{uuid}/Match/{matchId}/Forecasts")]
        public async Task<List<MatchForecastDto>> ListMatchForecasts([FromRoute] string uuid, [FromRoute] int matchId, CancellationToken ct)
        {
            return await _service.ListMatchForecasts(uuid, matchId, _context, ct);
        }

        [HttpPost]
        [Authorize]
        [Route("{uuid}/Forecast")]
        public async Task<IActionResult> SaveForecast([FromRoute] string uuid, [FromBody] ForecastDto forecast, CancellationToken ct)
        {
            try
            {
                await _service.SaveForecast(uuid, GetLogin()!, forecast, _context, ct);
                return NoContent();
            }
            catch (AlreadyException)
            {
                return Conflict(); // the match has started
            }
        }

        [HttpDelete]
        [Authorize]
        [Route("{uuid}/Forecast/{matchId}")]
        public async Task<IActionResult> RemoveForecast([FromRoute] string uuid, [FromRoute] int matchId, CancellationToken ct)
        {
            try
            {
                await _service.RemoveForecast(uuid, GetLogin()!, matchId, _context, ct);
                return NoContent();
            }
            catch (AlreadyException)
            {
                return Conflict(); // the match has started
            }
        }

        [HttpPost]
        [Authorize("SaveMatch")]
        [Route("{uuid}/UpdateMatch")]
        public async Task<RankingDto> UpdateMatch([FromRoute] string uuid, [FromBody] MatchDto match, CancellationToken ct)
        {
            using (LogContext.PushProperty("uid", uuid))
            {
                var login = GetLogin();
                await _service.UpdateMatch(match, login, uuid, _context, ct, GetSource(uuid));
                _logger.LogInformationWithData("SaveMatch", match);
                return await GetRanking(uuid, ct);
            }
        }


        [HttpPost]
        [Authorize("EditTourney")]
        [Route("{uuid}/Match/{matchId}/Move")]
        public async Task MoveMatch([FromRoute] string uuid, [FromRoute] int matchId, [FromBody] MoveMatchDto dto, CancellationToken ct)
        {
            await _service.MoveMatch(uuid, matchId, dto, _context, ct);
        }

        [HttpPost]
        [Authorize("EditTourney")]
        [Route("{uuid}/Announcement")]
        public async Task SaveAnnouncement([FromRoute] string uuid, [FromBody] AnnouncementDto dto, CancellationToken ct)
        {
            await _service.SaveAnnouncement(uuid, dto.Text, _context, ct);
        }

        [HttpPost]
        [Authorize("SaveMatch")]
        [Route("{uuid}/ClearMatch")]
        public async Task<RankingDto> ClearMatch([FromRoute] string uuid, [FromBody] MatchDto match, CancellationToken ct, [FromQuery] bool withSheet = false)
        {
            using (LogContext.PushProperty("uid", uuid))
            {
                var login = GetLogin();
                await _service.ClearMatch(match, login, uuid, _context, ct, GetSource(uuid), withSheet);
                _logger.LogInformationWithData("ClearMatch", match);
                return await GetRanking(uuid, ct);
            }
        }

        [HttpPost]
        [Authorize]
        [Route("{uuid}/ClearSimulations")]
        public async Task<RankingDto> ClearSimulations([FromRoute] string uuid, [FromBody] int[] ids, CancellationToken ct)
        {
            using (LogContext.PushProperty("uid", uuid))
            {
                var login = GetLogin();
                await _service.ClearSimulations(ids, login!, uuid, _context, ct);
                _logger.LogInformationWithData("ClearSimulation", ids);
                return await GetRanking(uuid, ct);
            }
        }


        [HttpPost]
        [Authorize("ScoreTourney")]
        [Route("{uuid}/Match/{matchId}/SaveEvent")]
        public async Task<RankingDto> SaveMatchEvent([FromRoute] string uuid, [FromRoute] int matchId, [FromBody] MatchEventDto dto, CancellationToken ct)
        {
            await _service.SaveMatchEvent(uuid, matchId, dto, _context, ct);
            return await GetRanking(uuid, ct);
        }

        [HttpPost]
        [Authorize("ScoreTourney")]
        [Route("{uuid}/Match/{matchId}/RemoveEvent/{eventId}")]
        public async Task<RankingDto> RemoveMatchEvent([FromRoute] string uuid, [FromRoute] int matchId, [FromRoute] int eventId, CancellationToken ct)
        {
            await _service.RemoveMatchEvent(uuid, matchId, eventId, _context, ct);
            return await GetRanking(uuid, ct);
        }

        [HttpPost]
        [Authorize("EditTourney")]
        [Route("{uuid}/UpdateTeam")]
        public async Task<RankingDto> UpdateTeam([FromRoute] string uuid, [FromBody] TeamDto teamDto, CancellationToken ct)
        {
            var login = GetLogin();
            teamDto.Logo = await _logoService.Store(teamDto.Logo, ct);
            await _service.UpdateTeam(uuid, teamDto, _context, ct);
            return await GetRanking(uuid, ct);
        }

        [HttpGet]
        [Authorize("EditTourney")]
        [Route("{uuid}/Players")]
        public async Task<List<PlayerDto>> ListPlayers([FromRoute] string uuid, CancellationToken ct)
        {
            return await _service.ListPlayers(_context, ct);
        }

        [HttpGet]
        [Route("{uuid}/Team/{teamId}/Result")]
        public async Task<TourneyResultDto> GetTourneyResult([FromRoute] string uuid, [FromRoute] int teamId, CancellationToken ct)
        {
            return await _service.GetTourneyResult(uuid, teamId, _context, ct);
        }

        [HttpGet]
        [Route("{uuid}/Team/{teamId}/PlayerHistory")]
        public async Task<List<PlayerHistoryDto>> ListPlayerHistory([FromRoute] string uuid, [FromRoute] int teamId, CancellationToken ct)
        {
            return await _service.ListPlayerHistory(uuid, teamId, _context, ct);
        }

        [HttpPost]
        [Authorize("EditTeam")]
        [Route("{uuid}/Team/{teamId}/SavePlayer")]
        public async Task<RankingDto> SaveTeamPlayer([FromRoute] string uuid, [FromRoute] int teamId, [FromBody] TeamPlayerDto dto, CancellationToken ct)
        {
            if (User.CanEditTourney(uuid))
            {
                await _service.SaveTeamPlayer(uuid, teamId, dto, _context, ct);
            }
            else
            {
                await _shareService.SaveOwnPlayer(uuid, teamId, dto, _context, ct);
            }
            return await GetRanking(uuid, ct);
        }

        [HttpPost]
        [Authorize("EditTeam")]
        [Route("{uuid}/Team/{teamId}/Match/{matchId}/ProposeScore")]
        public async Task<RankingDto> ProposeScore([FromRoute] string uuid, [FromRoute] int teamId, [FromRoute] int matchId, [FromBody] ScoreEntryDto dto, CancellationToken ct)
        {
            await _shareService.ProposeScore(uuid, teamId, matchId, dto, _context, ct);
            return await GetRanking(uuid, ct);
        }

        [HttpGet]
        [Route("{uuid}/ShareRights")]
        public async Task<ShareRightsDto> GetShareRights([FromRoute] string uuid, CancellationToken ct)
        {
            var teams = await _context.Team.Where(t => t.Tourneys.Any(x => x.Uid == uuid)).Select(t => t.Id).ToListAsync(ct);
            return new ShareRightsDto()
            {
                IsTable = User.IsTable(uuid),
                TeamIds = teams.Where(id => User.IsInRole(UserExtension.TeamRole(uuid, id))).ToList()
            };
        }

        [HttpGet]
        [Authorize("EditTourney")]
        [Route("{uuid}/Links")]
        public async Task<List<ShareLinkDto>> ListLinks([FromRoute] string uuid, CancellationToken ct)
        {
            return await _shareService.ListLinks(uuid, _context, ct);
        }

        [HttpPost]
        [Authorize("EditTourney")]
        [Route("{uuid}/Links")]
        public async Task<List<ShareLinkDto>> CreateLink([FromRoute] string uuid, [FromQuery] int? teamId, CancellationToken ct)
        {
            await _shareService.CreateLink(uuid, teamId, _context, ct);
            return await _shareService.ListLinks(uuid, _context, ct);
        }

        [HttpDelete]
        [Authorize("EditTourney")]
        [Route("{uuid}/Links/{id}")]
        public async Task<List<ShareLinkDto>> RemoveLink([FromRoute] string uuid, [FromRoute] int id, CancellationToken ct)
        {
            await _shareService.RemoveLink(uuid, id, _context, ct);
            return await _shareService.ListLinks(uuid, _context, ct);
        }

        [HttpPost]
        [Authorize("EditTourney")]
        [Route("{uuid}/Team/{teamId}/RemovePlayer/{id}")]
        public async Task<RankingDto> RemoveTeamPlayer([FromRoute] string uuid, [FromRoute] int teamId, [FromRoute] int id, CancellationToken ct)
        {
            await _service.RemoveTeamPlayer(uuid, teamId, id, _context, ct);
            return await GetRanking(uuid, ct);
        }

        [HttpPost]
        [Authorize("EditTourney")]
        [Route("{uuid}/UpdatePosition")]
        public async Task<RankingDto> UpdatePosition([FromRoute] string uuid, [FromBody] PositionDto positionDto, CancellationToken ct)
        {
            var login = GetLogin();
            await _service.UpdatePosition(uuid, positionDto, _context, ct);
            return await GetRanking(uuid, ct);
        }


        [HttpPost]
        [Route("{uuid}/SaveUserConfig")]
        public async Task<RankingDto> SaveUserConfig(string uuid, UserConfigDto config, CancellationToken ct)
        {
            var login = GetLogin();
            if (login != null)
            {
                await _service.SaveUserConfig(uuid, login, config, _context, ct);
            }
            return await GetRanking(uuid, ct);
        }

        // open to everyone: a parent can ask to remove the photo of a child
        [HttpPost]
        [Route("{uuid}/Gallery/{id}/Report")]
        [EnableRateLimiting("report")]
        public void ReportPhoto(string uuid, int id)
        {
            _messageService.ReportPhoto(uuid, id, _context);
        }

        [HttpGet]
        [Route("{uuid}/Prompt")]
        [EnableRateLimiting("public")]
        public async Task<string?> Prompt(string uuid, [FromQuery] string lang, [FromQuery] bool useEstimate, CancellationToken ct)
        {
            var login = GetLogin();
            var dto = await _service.CreateRanking(uuid, login, useEstimate, _context, ct);
            return await _aiService.Prompt(uuid, lang, login, dto, _context);
        }

        [HttpPost]
        [Authorize("ScoreTourney")]
        [Route("{uuid}/UpdateEvent")]
        public async Task<RankingDto> UpdatEvent([FromRoute] string uuid, [FromBody] EventDto dto, [FromQuery] bool useEstimate, CancellationToken ct)
        {
            using (LogContext.PushProperty("uid", uuid))
            {
                await _service.UpdateEvent(uuid, dto, _context, ct);
                return await GetRanking(uuid, ct);
            }
        }

        [HttpPost]
        [Route("{uuid}/Upload")]
        [EnableRateLimiting("public")]
        [RequestSizeLimit(10_000_000)]
        public async Task<IActionResult> OnPostUploadAsync([FromRoute] string uuid, List<IFormFile> files, CancellationToken ct)
        {
            long size = files.Sum(f => f.Length);

            foreach (var formFile in files)
            {
                if (formFile.Length > 0)
                {
                    using var stream = formFile.OpenReadStream();
                    await _messageService.UploadImage(stream, uuid, _context);
                }
            }

            return Ok(new { count = files.Count, size });
        }

    }
}
