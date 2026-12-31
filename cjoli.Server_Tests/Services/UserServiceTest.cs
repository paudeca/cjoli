using cjoli.Server.Dtos;
using cjoli.Server.Exceptions;
using cjoli.Server.Models;
using cjoli.Server.Services;
using Microsoft.EntityFrameworkCore.Storage;

namespace cjoli.Server_Tests.Services
{
    [Collection("CJoli")]
    public class UserServiceTest : AbstractTest, IDisposable
    {
        private readonly UserService _service;
        private readonly IDbContextTransaction _transaction;

        public UserServiceTest(UserService service, CJoliContext context) : base(context)
        {
            _service = service;
            _transaction = _context.Database.BeginTransaction();
        }

        public void Dispose()
        {
            _transaction.Rollback();
        }

        private User CreateUser()
        {
            var dto = new UserDto() { Login = "login", Password = "password" };
            return _service.Register(dto, _context);
        }

        [Fact]
        public void Register()
        {
            //Arrange
            var dto = new UserDto() { Login = "login", Password = "password" };
            //Act
            var user = _service.Register(dto, _context);
            //Assert
            Assert.NotNull(user);
            Assert.Equal("login", user.Login);
        }

        [Fact]
        public void Register_NoPassword()
        {
            //Arrange
            var dto = new UserDto() { Login = "login" };
            Assert.Throws<IllegalArgumentException>(() => _service.Register(new UserDto() { Login = " ", Password = "password" }, _context));
            //Act
            //Assert
            Assert.Throws<IllegalArgumentException>(() => _service.Register(dto, _context));
        }

        [Fact]
        public void Register_Already()
        {
            //Arrange
            var dto = new UserDto() { Login = "login", Password = "password" };
            _service.Register(dto, _context);
            //Act
            //Assert
            Assert.Throws<AlreadyException>(() => _service.Register(dto, _context));
        }

        [Fact]
        public async Task CreatePlayer()
        {
            var ct = CancellationToken.None;
            var player = await _service.CreatePlayer(" Marie ", _context, ct);
            Assert.Equal("Marie", player.Login);
            Assert.Matches("^[A-Z2-9]{6}$", player.Password);
            Assert.Equal(player.Password, _service.GetCode("Marie", _context));
            // typed on a phone
            Assert.NotEmpty(_service.Login("Marie", $" {player.Password.ToLower()} ", _context));
            Assert.Throws<InvalidLoginException>(() => _service.Login("Marie", "WRONG2", _context));

            await Assert.ThrowsAsync<AlreadyException>(() => _service.CreatePlayer("Marie", _context, ct));
            await Assert.ThrowsAsync<IllegalArgumentException>(() => _service.CreatePlayer(" a ", _context, ct));
            await Assert.ThrowsAsync<IllegalArgumentException>(() => _service.CreatePlayer(null, _context, ct));
        }

        [Fact]
        public async Task RenewCode()
        {
            var player = await _service.CreatePlayer("Marie", _context, CancellationToken.None);
            var old = player.Password;
            var code = _service.RenewCode(player.Id, _context);
            Assert.NotEqual(old, code);
            Assert.NotEmpty(_service.Login("Marie", code, _context));
            Assert.Throws<InvalidLoginException>(() => _service.Login("Marie", old, _context));
            // a temporary password for an account, never for the main admin
            var user = CreateUser();
            var password = _service.RenewCode(user.Id, _context);
            Assert.Matches("^[A-Z2-9]{10}$", password);
            Assert.NotEmpty(_service.Login(user.Login, password, _context));
            Assert.Throws<InvalidLoginException>(() => _service.Login(user.Login, "password", _context));
            Assert.Throws<NotFoundException>(() => _service.RenewCode(CreateUser("ADMIN").Id, _context));
        }

        [Fact]
        public void RemoveUser_WithEstimates()
        {
            var user = CreateUser("USER");
            var match = Match(CreateTourney());
            match.Estimates.Add(new MatchEstimate() { Match = match, User = user });
            _context.SaveChanges();
            _service.RemoveUser(user.Id, _context);
            Assert.Empty(_context.Users.Where(u => u.Id == user.Id));
        }

        [Fact]
        public void GetCode_NeverAPassword()
        {
            Assert.Null(_service.GetCode(CreateUser().Login, _context));
        }

        [Fact]
        public void GetUserDetail()
        {
            //Arrange
            var user = CreateUser();
            //Act
            var u = _service.GetUserDetail(user.Login, _context);
            //Assert
            Assert.Equal(user.Login, u.Login);
        }

        [Fact]
        public void GetUserDetail_NotFound()
        {
            //Arrange
            //Act
            //Assert
            Assert.Throws<NotFoundException>(() => _service.GetUserDetail("", _context));
        }

        [Fact]
        public void Update()
        {
            //Arrange
            var user = CreateUser();
            //Act
            var result = _service.Update(user.Login, "password", "new", _context);
            //Assert
            Assert.True(result);
            Assert.NotEmpty(_service.Login(user.Login, "new", _context));
            Assert.Throws<InvalidLoginException>(() => _service.Update(user.Login, "password", "other", _context));
            Assert.Throws<InvalidLoginException>(() => _service.Update(user.Login, null, "other", _context));
        }

        [Fact]
        public void Login()
        {
            //Arrange
            var user = CreateUser();
            //Act
            var token = _service.Login(user.Login, user.Password, _context);
            //Assert
            Assert.NotNull(token);
        }

    }
}
