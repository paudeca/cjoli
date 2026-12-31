using cjoli.Server.Dtos;
using cjoli.Server.Extensions;
using cjoli.Server.Models;
using cjoli.Server.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace cjoli.Server.Controllers
{

    [ApiController]
    [Authorize("IsAdmin")]
    [Route("[controller]")]
    public class SettingController : ControllerBase
    {
        private readonly CJoliService _service;
        private readonly SettingService _settingService;
        private readonly UserService _userService;
        private readonly CJoliContext _context;
        private readonly SynchroService _synchroService;
        private readonly LogoService _logoService;

        public SettingController(CJoliService service, SettingService settingService, UserService userService, SynchroService synchroService, LogoService logoService, CJoliContext context)
        {
            _service = service;
            _settingService = settingService;
            _userService = userService;
            _context = context;
            _synchroService = synchroService;
            _logoService = logoService;
        }


        [HttpGet]
        [Route("Teams")]
        public async Task<List<TeamDto>> ListTeams(CancellationToken ct)
        {
            return (await _service.ListTeams(_context, ct)).Select(x => x.ToDto()).ToList();
        }

        [HttpPost]
        [Route("Tourney")]
        public async Task<ActionResult<TourneyDto>> Update(TourneyDto tourney, CancellationToken ct)
        {
            if (!User.CanEditTourney(tourney.Uid))
            {
                return Forbid();
            }
            // a new tourney never replaces another one
            if (tourney.Id == 0 && _context.Tourneys.Any(t => t.Uid == tourney.Uid))
            {
                return Conflict();
            }
            await _logoService.Store(tourney.Teams ?? [], ct);
            var schedule = await _service.GetSchedule(tourney.Uid!, _context, ct);
            var saved = _settingService.Import(tourney, _context);
            _service.NotifyMoved(saved.Uid, schedule, _context);
            return saved.ToDto();
        }

        [HttpGet]
        [Route("Tourney/{uid}/ToDo")]
        [Authorize("EditTourney")]
        public ToDoDto GetToDo(string uid)
        {
            return new ToDoDto()
            {
                WaitingPhotos = _settingService.CountWaitingPhotos(uid, _context),
                LastSynchro = _synchroService.GetLastSynchro(uid)
            };
        }

        [HttpPost]
        [Route("Tourney/{uid}/Synchro")]
        [Authorize("EditTourney")]
        public async Task<TourneyDto?> SynchroAsync(string uid)
        {
            return (await _synchroService.Synchro(uid, _context, null))?.ToDto();
        }



        [HttpPost]
        [Route("User/{user}/admins")]
        [Authorize("IsRootAdmin")]
        public void SaveUserAdmins(int user, int[] tourneys)
        {
            _userService.SaveUserAdmins(user, tourneys, _context);
        }

        [HttpPost]
        [Route("{uid}/Message")]
        [Authorize("EditTourney")]
        public void UpdateMessage(string uid, MessageDto message)
        {
            _settingService.UpdateMessage(message, uid, _context);
        }

        [HttpPost]
        [Route("{uid}/Messages/Publish")]
        [Authorize("EditTourney")]
        public void PublishMessages(string uid, int[] ids)
        {
            _settingService.PublishMessages(ids, uid, _context);
        }

        [HttpDelete]
        [Route("{uid}/Message/{msgId}")]
        [Authorize("EditTourney")]
        public void DeleteMessage(string uid, int msgId)
        {
            _settingService.DeleteMessage(msgId, uid, _context);
        }


        [HttpDelete]
        [Route("Tourney/{uid}")]
        [Authorize("IsRootAdmin")]
        public void RemoveTourney(string uid)
        {
            _settingService.RemoveTourney(uid, _context);
        }

        [HttpPost]
        [Route("Tourney/{uid}/teams/{teamId}/replace/{newTeamId}")]
        [Authorize("EditTourney")]
        public TourneyDto ReplaceTeam(string uid, int teamId, int newTeamId)
        {
            return _settingService.ReplaceTeam(uid, teamId, newTeamId, _context).ToDto();
        }



        [HttpDelete]
        [Route("Tourney/{uid}/teams/{teamId}")]
        [Authorize("EditTourney")]
        public TourneyDto RemoveTeam(string uid, int teamId)
        {
            return _settingService.RemoveTeam(uid, teamId, _context).ToDto();
        }

        [HttpDelete]
        [Route("Tourney/{uid}/phases/{phaseId}")]
        [Authorize("EditTourney")]
        public TourneyDto RemovePhase(string uid, int phaseId)
        {
            return _settingService.RemovePhase(uid, phaseId, _context).ToDto();
        }

        [HttpDelete]
        [Route("Tourney/{uid}/phases/{phaseId}/squads/{squadId}")]
        [Authorize("EditTourney")]
        public TourneyDto RemoveSquad(string uid, int phaseId, int squadId)
        {
            return _settingService.RemoveSquad(uid, phaseId, squadId, _context).ToDto();
        }

        [HttpDelete]
        [Route("Tourney/{uid}/phases/{phaseId}/squads/{squadId}/positions/{positionId}")]
        [Authorize("EditTourney")]
        public TourneyDto RemovePosition(string uid, int phaseId, int squadId, int positionId)
        {
            return _settingService.RemovePosition(uid, phaseId, squadId, positionId, _context).ToDto();
        }

        [HttpDelete]
        [Route("Tourney/{uid}/phases/{phaseId}/squads/{squadId}/matches/{matchId}")]
        [Authorize("EditTourney")]
        public TourneyDto RemoveMatch(string uid, int phaseId, int squadId, int matchId)
        {
            return _settingService.RemoveMatch(uid, phaseId, squadId, matchId, _context).ToDto();
        }

        [HttpDelete]
        [Route("Tourney/{uid}/ranks/{rankId}")]
        [Authorize("EditTourney")]
        public TourneyDto RemoveRank(string uid, int rankId)
        {
            return _settingService.RemoveRank(uid, rankId, _context).ToDto();
        }

        [HttpPost]
        [Route("users/{userId}/code")]
        [Authorize("IsRootAdmin")]
        public string RenewCode(int userId)
        {
            return _userService.RenewCode(userId, _context);
        }

        [HttpDelete]
        [Route("users/{userId}")]
        [Authorize("IsRootAdmin")]
        public void RemoveUser(int userId)
        {
            _userService.RemoveUser(userId, _context);
        }

        [HttpDelete]
        [Route("Tourney/{uid}/phases/{phaseId}/events/{eventId}")]
        [Authorize("EditTourney")]
        public TourneyDto RemoveEvent(string uid, int phaseId, int eventId)
        {
            return _settingService.RemoveEvent(uid, phaseId, eventId, _context).ToDto();
        }



    }
}
