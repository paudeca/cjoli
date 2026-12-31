using cjoli.Server.Dtos;
using cjoli.Server.Exceptions;
using cjoli.Server.Extensions;
using cjoli.Server.Models;
using cjoli.Server.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using System.Security.Claims;

namespace cjoli.Server.Controllers
{

    [ApiController]
    [Route("[controller]")]
    public class UserController : ControllerBase
    {
        private readonly UserService _service;
        private readonly CJoliContext _context;
        private readonly ILogger<UserController> _logger;
        private readonly MessageService _messageService;

        public UserController(UserService service, CJoliContext context, ILogger<UserController> logger, MessageService messageService)
        {
            _service = service;
            _context = context;
            _logger = logger;
            _messageService = messageService;
        }

        private string? GetLogin()
        {
            if (User.Identity == null || !this.User.Identity.IsAuthenticated)
            {
                return null;
            }
            return User.Claims.First(i => i.Type == ClaimTypes.NameIdentifier).Value;
        }

        [HttpGet]
        public UserDto? Get()
        {
            var login = GetLogin();
            if (login == null)
            {
                return null;
            }
            return _service.GetUserDetail(login, _context).ToDto();
        }

        [HttpGet]
        [Route("List")]
        [Authorize("IsRootAdmin")]
        public List<UserDto>? List()
        {
            return _service.ListUsers(_context).ToDto();
        }


        [HttpPost]
        [Route("Register")]
        [EnableRateLimiting("login")]
        public ActionResult<UserDto> Register(UserDto dto)
        {
            _logger.LogInformation("User register {@data}",dto.Login);
            try
            {
                return _service.Register(dto, _context).ToDto();
            }
            catch (AlreadyException)
            {
                return Conflict();
            }
            catch (IllegalArgumentException)
            {
                return BadRequest();
            }
        }

        // a pseudonym is enough to make forecasts: the answer gives the code
        [HttpPost]
        [Route("Player")]
        [EnableRateLimiting("login")]
        public async Task<ActionResult<UserDto>> CreatePlayer(UserDto dto, CancellationToken ct)
        {
            try
            {
                var user = await _service.CreatePlayer(dto.Login, _context, ct);
                var player = user.ToDto();
                player.Password = user.Password;
                return player;
            }
            catch (AlreadyException)
            {
                return Conflict();
            }
            catch (IllegalArgumentException)
            {
                return BadRequest();
            }
        }

        [HttpGet]
        [Route("Code")]
        [Authorize]
        public string? GetCode()
        {
            return _service.GetCode(GetLogin()!, _context);
        }

        // limited: the code of a player is short
        [HttpPost]
        [Route("Login")]
        [EnableRateLimiting("login")]
        public IResult Login(UserDto userDto)
        {
            _logger.LogInformation("Login user {login}", userDto.Login);
            if (string.IsNullOrEmpty(userDto.Password))
            {
                throw new IllegalArgumentException("password");
            }
            string token = _service.Login(userDto.Login, userDto.Password, _context);
            _logger.LogDebug("User connected");
            _messageService.CleanMessage(_context);
            return Results.Ok(token);
        }

        [HttpPost]
        [Route("Update")]
        [EnableRateLimiting("login")]
        public ActionResult<bool> Update(UserDto user)
        {
            _logger.LogInformation("Update user {login}", GetLogin());
            var login = GetLogin();
            if (login == null || string.IsNullOrEmpty(user.Password))
            {
                return false;
            }
            try
            {
                return _service.Update(login, user.CurrentPassword, user.Password, _context);
            }
            // not 401: the user stays connected
            catch (InvalidLoginException)
            {
                return BadRequest();
            }
        }

    }
}
