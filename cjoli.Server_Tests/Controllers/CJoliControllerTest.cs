using cjoli.Server.Controllers;
using cjoli.Server.Dtos;
using cjoli.Server.Exceptions;
using cjoli.Server.Models;
using cjoli.Server.Services;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore.Storage;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Logging.Abstractions;
using System.Security.Claims;

namespace cjoli.Server_Tests.Controllers
{
    [Collection("CJoli")]
    public class CJoliControllerTest : AbstractTest, IDisposable
    {
        private const string Notif = "notif1;notif2";
        private const string Number = "number";

        private readonly CJoliService _service;
        private readonly SettingService _settingService;
        private readonly IMemoryCache _cache;
        private readonly IDbContextTransaction _transaction;

        public CJoliControllerTest(CJoliService service, SettingService settingService, IMemoryCache cache, CJoliContext context) : base(context)
        {
            _service = service;
            _settingService = settingService;
            _cache = cache;
            ClearCache();
            _transaction = _context.Database.BeginTransaction();
        }

        public void Dispose()
        {
            _transaction.Rollback();
            ClearCache();
        }

        private void ClearCache()
        {
            _cache.Remove("uid");
            _cache.Remove("tourneys");
        }

        // without role: an anonymous visitor
        private CJoliController CreateController(string? role = null)
        {
            var identity = role == null
                ? new ClaimsIdentity()
                : new ClaimsIdentity([new Claim(ClaimTypes.NameIdentifier, "login"), new Claim(ClaimTypes.Role, role)], "test");
            return new CJoliController(_service, _settingService, null!, null!, null!, null!, _context, NullLogger<CJoliController>.Instance)
            {
                ControllerContext = new ControllerContext() { HttpContext = new DefaultHttpContext() { User = new ClaimsPrincipal(identity) } }
            };
        }

        private void CreateTourneyWithNotif()
        {
            var tourney = CreateTourney();
            tourney.WhatsappNotif = Notif;
            tourney.WhatsappNumber = Number;
            _context.SaveChanges();
        }

        private static async Task<List<TourneyDto>> GetAll(CJoliController controller) =>
        [
            Assert.Single(await controller.ListTourneys(CancellationToken.None)),
            (await controller.GetRanking("uid", CancellationToken.None)).Tourney!,
            await controller.Export("uid", CancellationToken.None)
        ];

        // the positions of CreateTourney have no value to import them again
        private static TourneyDto OnlySettings(TourneyDto tourney) => tourney with { Teams = [], Phases = [], Ranks = [] };

        [Theory]
        [InlineData(null, false)]
        [InlineData("PLAYER", false)]
        [InlineData("TABLE_uid", false)]
        [InlineData("ADMIN_other", false)]
        [InlineData("ADMIN_uid", true)]
        [InlineData("ADMIN", true)]
        public async Task WhatsappNotif_OnlyForAdmin(string? role, bool isVisible)
        {
            //Arrange
            CreateTourneyWithNotif();
            //Act
            var tourneys = await GetAll(CreateController(role));
            //Assert
            Assert.All(tourneys, t => Assert.Equal(isVisible ? Notif : null, t.WhatsappNotif));
            Assert.All(tourneys, t => Assert.Equal(Number, t.WhatsappNumber));
        }

        [Fact]
        public async Task WhatsappNotif_SharedCache()
        {
            //Arrange
            CreateTourneyWithNotif();
            //Act: the same login, so the same ranking in the cache
            await GetAll(CreateController("PLAYER"));
            var tourneys = await GetAll(CreateController("ADMIN_uid"));
            var after = await GetAll(CreateController("PLAYER"));
            //Assert
            Assert.All(tourneys, t => Assert.Equal(Notif, t.WhatsappNotif));
            Assert.All(after, t => Assert.Null(t.WhatsappNotif));
        }

        [Fact]
        public async Task Export_NotVisibleYet()
        {
            //Arrange
            var tourney = CreateTourney();
            tourney.DisplayTime = Tomorrow;
            _context.SaveChanges();
            //Act & Assert
            await Assert.ThrowsAsync<NotFoundException>(() => CreateController().Export("uid", CancellationToken.None));
            await Assert.ThrowsAsync<NotFoundException>(() => CreateController("ADMIN_other").Export("uid", CancellationToken.None));
            Assert.Equal("uid", (await CreateController("ADMIN_uid").Export("uid", CancellationToken.None)).Uid);
        }

        [Fact]
        public async Task WhatsappNotif_SavedByAdmin()
        {
            //Arrange
            CreateTourneyWithNotif();
            var controller = CreateController("ADMIN_uid");
            var tourney = (await controller.GetRanking("uid", CancellationToken.None)).Tourney!;
            //Act & Assert: what the settings page posts back
            Assert.Equal(Notif, _settingService.Import(OnlySettings(tourney), _context).WhatsappNotif);

            _settingService.Import(OnlySettings(tourney) with { WhatsappNotif = "notif3" }, _context);
            Assert.Equal("notif3", (await controller.GetRanking("uid", CancellationToken.None)).Tourney!.WhatsappNotif);

            // hidden: null keeps the numbers
            var hidden = (await CreateController().GetRanking("uid", CancellationToken.None)).Tourney!;
            Assert.Equal("notif3", _settingService.Import(OnlySettings(hidden), _context).WhatsappNotif);
        }
    }
}
