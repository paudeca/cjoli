using cjoli.Server.Dtos;
using cjoli.Server.Exceptions;
using cjoli.Server.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;

namespace cjoli.Server.Services
{
    public class UserService
    {
        // plays the forecasts with a pseudonym: the password is a code given by the server
        public const string Player = "PLAYER";
        // no letter or digit which looks like another one
        private const string CodeChars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

        private readonly IConfiguration _configuration;
        private readonly AIService _aiService;
        private readonly ILogger<UserService> _logger;
        public UserService(IConfiguration configuration, AIService aiService, ILogger<UserService> logger)
        {
            _configuration = configuration;
            _aiService = aiService;
            _logger = logger;
        }

        public User Register(UserDto userDto, CJoliContext context)
        {
            if (string.IsNullOrEmpty(userDto.Password))
            {
                throw new IllegalArgumentException("Password");
            }
            if (string.IsNullOrWhiteSpace(userDto.Login) || IsInsult(userDto.Login, context).Result)
            {
                throw new IllegalArgumentException("Login");
            }

            User? user = context.Users.SingleOrDefault(u => u.Login == userDto.Login);
            if (user != null)
            {
                throw new AlreadyException($"User with login:{userDto.Login} already exists");
            }
            var source = _configuration["Source"] ?? "prod";

            user = new User() { Login = userDto.Login, Password = userDto.Password, Source = source };
            context.Users.Add(user);
            context.SaveChanges();
            return user;
        }

        public async Task<User> CreatePlayer(string? login, CJoliContext context, CancellationToken ct)
        {
            login = login?.Trim() ?? "";
            if (login.Length < 2 || login.Length > 20 || await IsInsult(login, context))
            {
                throw new IllegalArgumentException("Login");
            }
            if (await context.Users.AnyAsync(u => u.Login == login, ct))
            {
                throw new AlreadyException($"User with login:{login} already exists");
            }
            var user = new User()
            {
                Login = login,
                Password = CreateCode(),
                Role = Player,
                Source = _configuration["Source"] ?? "prod"
            };
            context.Users.Add(user);
            await context.SaveChangesAsync(ct);
            return user;
        }

        private static string CreateCode(int length = 6) => RandomNumberGenerator.GetString(CodeChars, length);

        // for a player who lost the code, or a temporary password for an account, longer as it can edit a tourney.
        // The phones already connected stay connected
        public string RenewCode(int userId, CJoliContext context)
        {
            User user = context.Users.SingleOrDefault(u => u.Id == userId && u.Role != "ADMIN") ?? throw new NotFoundException("User", userId);
            user.Password = user.Role == Player ? CreateCode() : CreateCode(10);
            context.SaveChanges();
            return user.Password;
        }

        // without an answer everybody can still register: an admin can remove a user
        private async Task<bool> IsInsult(string login, CJoliContext context)
        {
            try
            {
                return await _aiService.CheckLogin(login, context).WaitAsync(TimeSpan.FromSeconds(5)) == "true";
            }
            catch (Exception e)
            {
                _logger.LogWarning(e, "Unable to check the login");
                return false;
            }
        }

        // to play on another phone. Never the password that somebody chose
        public string? GetCode(string login, CJoliContext context)
        {
            User user = GetUser(login, context);
            return user.Role == Player ? user.Password : null;
        }

        public User GetUser(string login, CJoliContext context)
        {
            User? user = context.Users.SingleOrDefault(u => u.Login == login);
            if (user == null)
            {
                throw new NotFoundException("User", login);
            }
            return user;
        }

        public User GetUserDetail(string login, CJoliContext context)
        {
            User? user = context.Users
                .Include(u => u.Configs).ThenInclude(c => c.Tourney)
                .Include(u => u.Configs).ThenInclude(c => c.FavoriteTeam)
                .SingleOrDefault(u => u.Login == login);
            if (user == null)
            {
                throw new NotFoundException("User", login);
            }
            return user;
        }

        public List<User> ListUsers(CJoliContext context)
        {
            var source = _configuration["Source"];
            return context.Users.Where(u => u.Role != "ADMIN" && u.Source == source).Include(u => u.Configs).ThenInclude(c => c.Tourney).ToList();
        }


        // the current one: a phone left connected is not enough to take the account
        public bool Update(string login, string? currentPassword, string password, CJoliContext context)
        {
            User user = GetUser(login, context);
            if (user.Password != currentPassword)
            {
                throw new InvalidLoginException(login);
            }
            user.Password = password;
            context.SaveChanges();
            return true;
        }

        public string Login(string login, string password, CJoliContext context)
        {
            User user = GetUserDetail(login, context);
            if (user.Role == Player)
            {
                password = password.Trim().ToUpperInvariant();
            }
            if (user.Password != password)
            {
                throw new InvalidLoginException(login);
            }
            var key = _configuration["JwtKey"];
            if (key == null)
            {
                throw new IllegalArgumentException("JwtKey not defined in configuration");
            }

            var claims = new List<Claim>()
            {
                    new Claim("Id", Guid.NewGuid().ToString()),
                    new Claim(JwtRegisteredClaimNames.Sub, user.Login), // as saved: also the key of the cache
                    new Claim(JwtRegisteredClaimNames.Email, user.Login),
                    new Claim(JwtRegisteredClaimNames.Jti,Guid.NewGuid().ToString()),
                    new Claim(ClaimTypes.Role, user.Role ?? "AGENT"),
            };

            var adminTourneys = user.Configs.Where(c => c.IsAdmin).Select(c => new Claim(ClaimTypes.Role, $"ADMIN_{c.Tourney.Uid}")).ToList();
            if (adminTourneys.Count > 0)
            {
                claims.Add(new Claim(ClaimTypes.Role, "ADMIN_LOCAL"));
                claims.AddRange(adminTourneys);
            }

            var tokenDescriptor = new SecurityTokenDescriptor
            {
                Subject = new ClaimsIdentity(claims),
                // a player only makes forecasts, and keeps the points from one tourney to another
                Expires = DateTime.UtcNow.AddDays(user.Role == Player && adminTourneys.Count == 0 ? 365 : 7),
                Issuer = _configuration["Jwt:Issuer"],
                Audience = _configuration["Jwt:Audience"],
                SigningCredentials = new SigningCredentials(new SymmetricSecurityKey(Encoding.UTF8.GetBytes(key)), SecurityAlgorithms.HmacSha512Signature)
            };
            var tokenHandler = new JwtSecurityTokenHandler();
            var token = tokenHandler.CreateToken(tokenDescriptor);
            var jwtToken = tokenHandler.WriteToken(token);
            return jwtToken;

        }

        public async Task SaveUserConfig(Tourney tourney, User user, UserConfigDto dto, CJoliContext context, CancellationToken ct)
        {
            UserConfig? config = user.Configs.FirstOrDefault(c => c.Tourney.Id == tourney.Id);
            if (config == null)
            {
                config = new UserConfig() { User = user, Tourney = tourney };
                user.Configs.Add(config);
            }
            config.UseCustomEstimate = dto.UseCustomEstimate;
            config.FavoriteTeam = dto.FavoriteTeamId > 0 ? tourney.Teams.SingleOrDefault(t => t.Id == dto.FavoriteTeamId) : null;
            await context.SaveChangesAsync(ct);
        }

        public void SaveUserAdmins(int userId, int[] tourneys, CJoliContext context)
        {
            User? user = context.Users.Include(u => u.Configs).SingleOrDefault(u => u.Id == userId);
            if (user == null)
            {
                throw new NotFoundException("User", userId);
            }
            user.Configs.ToList().ForEach(c =>
            {
                c.IsAdmin = false;
            });
            tourneys.ToList().ForEach(tourneyId =>
            {
                Tourney tourney = context.Tourneys.Single(t => t.Id == tourneyId);
                UserConfig? config = user.Configs.SingleOrDefault(c => c.Tourney == tourney);
                if (config == null)
                {
                    config = new UserConfig() { User = user, Tourney = tourney };
                    user.Configs.Add(config);
                }
                config.IsAdmin = true;
            });
            context.SaveChanges();
        }

        public void RemoveUser(int userId, CJoliContext context)
        {
            User user = context.Users.Single(u => u.Id == userId);
            context.RemoveRange(context.MatchEstimate.Where(e => e.User == user)); // of the simulation
            context.Remove(user);
            context.SaveChanges();
        }

    }
}
