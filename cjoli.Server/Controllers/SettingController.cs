using AutoMapper;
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
        private readonly IMapper _mapper;
        private readonly CJoliContext _context;
        private readonly SynchroService _synchroService;

        public SettingController(CJoliService service, SettingService settingService, UserService userService, SynchroService synchroService, IMapper mapper, CJoliContext context)
        {
            _service = service;
            _settingService = settingService;
            _userService = userService;
            _mapper = mapper;
            _context = context;
            _synchroService = synchroService;
        }


        [HttpGet]
        [Route("Teams")]
        public async Task<List<TeamDto>> ListTeams(CancellationToken ct)
        {
            return (await _service.ListTeams(_context, ct)).Select(_mapper.Map<TeamDto>).ToList();
        }

        [HttpPost]
        [Route("Tourney")]
        public ActionResult<TourneyDto> Update(TourneyDto tourney)
        {
            if (!User.CanEditTourney(tourney.Uid))
            {
                return Forbid();
            }
            return _mapper.Map<TourneyDto>(_settingService.Import(tourney, _context));
        }

        [HttpPost]
        [Route("Tourney/{uid}/Synchro")]
        [Authorize("EditTourney")]
        public async Task<TourneyDto> SynchroAsync(string uid)
        {
            return _mapper.Map<TourneyDto>(await _synchroService.Synchro(uid, _context, null));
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
            return _mapper.Map<TourneyDto>(_settingService.ReplaceTeam(uid, teamId, newTeamId, _context));
        }



        [HttpDelete]
        [Route("Tourney/{uid}/teams/{teamId}")]
        [Authorize("EditTourney")]
        public TourneyDto RemoveTeam(string uid, int teamId)
        {
            return _mapper.Map<TourneyDto>(_settingService.RemoveTeam(uid, teamId, _context));
        }

        [HttpDelete]
        [Route("Tourney/{uid}/phases/{phaseId}")]
        [Authorize("EditTourney")]
        public TourneyDto RemovePhase(string uid, int phaseId)
        {
            return _mapper.Map<TourneyDto>(_settingService.RemovePhase(uid, phaseId, _context));
        }

        [HttpDelete]
        [Route("Tourney/{uid}/phases/{phaseId}/squads/{squadId}")]
        [Authorize("EditTourney")]
        public TourneyDto RemoveSquad(string uid, int phaseId, int squadId)
        {
            return _mapper.Map<TourneyDto>(_settingService.RemoveSquad(uid, phaseId, squadId, _context));
        }

        [HttpDelete]
        [Route("Tourney/{uid}/phases/{phaseId}/squads/{squadId}/positions/{positionId}")]
        [Authorize("EditTourney")]
        public TourneyDto RemovePosition(string uid, int phaseId, int squadId, int positionId)
        {
            return _mapper.Map<TourneyDto>(_settingService.RemovePosition(uid, phaseId, squadId, positionId, _context));
        }

        [HttpDelete]
        [Route("Tourney/{uid}/phases/{phaseId}/squads/{squadId}/matches/{matchId}")]
        [Authorize("EditTourney")]
        public TourneyDto RemoveMatch(string uid, int phaseId, int squadId, int matchId)
        {
            return _mapper.Map<TourneyDto>(_settingService.RemoveMatch(uid, phaseId, squadId, matchId, _context));
        }

        [HttpDelete]
        [Route("Tourney/{uid}/ranks/{rankId}")]
        [Authorize("EditTourney")]
        public TourneyDto RemoveRank(string uid, int rankId)
        {
            return _mapper.Map<TourneyDto>(_settingService.RemoveRank(uid, rankId, _context));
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
            return _mapper.Map<TourneyDto>(_settingService.RemoveEvent(uid, phaseId, eventId, _context));
        }



    }
}
