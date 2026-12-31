using cjoli.Server;
using cjoli.Server.Dtos;
using cjoli.Server.Exceptions;
using cjoli.Server.Models;
using cjoli.Server.Services;
using Microsoft.EntityFrameworkCore.Storage;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;
using PhotoSauce.MagicScaler;

namespace cjoli.Server_Tests.Services
{
    [Collection("CJoli")]
    public class SettingServiceTest : IDisposable
    {
        private readonly SettingService _service;
        private readonly CJoliService _cjoli;
        private readonly MessageService _messages;
        private readonly Mock<StorageService> _storage;
        private readonly Mock<PushService> _push;
        private readonly CJoliContext _context;
        private readonly IDbContextTransaction _transaction;

        public SettingServiceTest(SettingService service, CJoliService cjoli, Mock<PushService> push, CJoliContext context, IConfiguration configuration)
        {
            _storage = new Mock<StorageService>(configuration);
            // only the photos sent from the site and the app
            _messages = new MessageService(null!, _storage.Object, null!, null!, NullLogger<MessageService>.Instance, configuration);
            _push = push;
            _push.Invocations.Clear();
            _service = service;
            _cjoli = cjoli;
            _context = context;
            _transaction = _context.Database.BeginTransaction();
        }

        public void Dispose()
        {
            _transaction.Rollback();
        }

        private TourneyDto CreateTourney(int teamId = 0)
        {
            return new TourneyDto()
            {
                Teams = [new TeamDto() { Id = teamId, Name = "team" }],
                Phases = [new PhaseDto() {
                    Name = "phase",
                    Squads = [new SquadDto() {
                        Name = "squad",
                        Positions = [new PositionDto() {
                            Value=1,
                            TeamId = teamId,
                            ParentPosition = new ParentPositionDto(){Phase="phase",Squad="squad"}
                        }],
                        Matches = [ new MatchDto() { PositionA=1, PositionB=1}]
                    }]
                }],
                Ranks = [new RankDto() { Order = 1, Phase = "phase", Squad = "squad" }]
            };
        }

        [Fact]
        public void Import()
        {
            //Arrange
            var dto = CreateTourney();
            //Act
            var tourney = _service.Import(dto, _context);
            //Assert
            Assert.True(tourney.Id > 0);
            Assert.NotNull(tourney.Uid);
            var team = Assert.Single(tourney.Teams);
            Assert.True(team.Id > 0);
            Assert.Equal("team", team.Name);
            var phase = Assert.Single(tourney.Phases);
            Assert.True(phase.Id > 0);
            Assert.Equal("phase", phase.Name);
            var squad = Assert.Single(phase.Squads);
            Assert.True(squad.Id > 0);
            Assert.Equal("squad", squad.Name);
            var position = Assert.Single(squad.Positions);
            Assert.True(position.Id > 0);
            var match = Assert.Single(squad.Matches);
            Assert.True(match.Id > 0);
            var rank = Assert.Single(tourney.Ranks);
            Assert.True(rank.Id > 0);
        }

        [Fact]
        public void Import_Update()
        {
            //Arrange
            var dto = CreateTourney();
            var t = _service.Import(dto, _context);
            dto.Uid = t.Uid;
            dto.Name = "newName";
            dto.Teams.First().Id = t.Teams.First().Id;
            //Act
            var tourney = _service.Import(dto, _context);
            //Assert
            Assert.Equal("newName", tourney.Name);
        }

        [Fact]
        public void Import_MatchDuration()
        {
            //Arrange
            var dto = CreateTourney();
            dto.MatchDuration = 20;
            //Act & Assert
            var tourney = _service.Import(dto, _context);
            Assert.Equal(20, tourney.MatchDuration);
            dto.Uid = tourney.Uid;
            dto.Teams.First().Id = tourney.Teams.First().Id;
            dto.MatchDuration = null;
            Assert.Equal(20, _service.Import(dto, _context).MatchDuration);
        }

        [Fact]
        public void Import_HostTeam()
        {
            //Arrange
            var dto = CreateTourney();
            var tourney = _service.Import(dto, _context);
            var teamId = tourney.Teams.First().Id;
            dto.Uid = tourney.Uid;
            dto.Teams.First().Id = teamId;
            //Act & Assert
            dto.HostTeamId = teamId;
            Assert.Equal(teamId, _service.Import(dto, _context).ToDto().HostTeamId);
            dto.HostTeamId = null;
            Assert.Equal(teamId, _service.Import(dto, _context).HostTeamId);
            dto.HostTeamId = 0;
            Assert.Null(_service.Import(dto, _context).HostTeamId);
        }

        [Fact]
        public void ReplaceTeam_KeepsTheHost()
        {
            //Arrange
            var tourney = _service.Import(CreateTourney(), _context);
            var team = tourney.Teams.First();
            team.TeamDatas.Add(new TeamData() { Team = team, Tourney = tourney });
            var newTeam = new Team() { Name = "newTeam" };
            _context.Add(newTeam);
            tourney.HostTeamId = team.Id;
            _context.SaveChanges();
            //Act
            var result = _service.ReplaceTeam(tourney.Uid, team.Id, newTeam.Id, _context);
            //Assert
            Assert.Equal(newTeam.Id, result.HostTeamId);
        }

        [Fact]
        public void Import_KeepsTheScoresAndClearsTheDisplayTime()
        {
            //Arrange
            var dto = CreateTourney();
            dto.DisplayTime = Tourney.HiddenTime;
            var tourney = _service.Import(dto, _context);
            Assert.True(tourney.IsHidden);
            var match = tourney.Phases[0].Squads[0].Matches[0];
            match.ScoreA = 3;
            match.Done = true;
            _context.SaveChanges();
            // the settings were opened before the score
            dto.Uid = tourney.Uid;
            dto.DisplayTime = null;
            dto.Teams[0].Id = tourney.Teams[0].Id;
            var matchDto = dto.Phases[0].Squads[0].Matches[0];
            matchDto.Id = match.Id;
            matchDto.Location = "Rink";
            //Act
            _service.Import(dto, _context);
            //Assert
            Assert.False(tourney.IsHidden);
            Assert.Equal((3, true, "Rink"), (match.ScoreA, match.Done, match.Location));
        }

        [Fact]
        public void UpdateMessage()
        {
            //Arrange
            var tourney = _service.Import(CreateTourney(), _context);
            var message = new Message() { MessageId = "id", From = "from", To = "to", MessageType = "text", Destination = "inbound", Tourney = tourney };
            _context.Messages.Add(message);
            _context.SaveChanges();
            var dto = new MessageDto() { Id = message.Id, MessageId = "id", MessageType = "text", IsPublished = true };
            //Act & Assert
            Assert.Throws<InvalidOperationException>(() => _service.UpdateMessage(dto, "other", _context));
            Assert.False(message.IsPublished);
            _service.UpdateMessage(dto, tourney.Uid, _context);
            Assert.True(message.IsPublished);
            Assert.Empty(_push.Invocations);
        }

        [Fact]
        public void UpdateMessage_NotifiesNewPhoto()
        {
            //Arrange
            var tourney = _service.Import(CreateTourney(), _context);
            var message = new Message() { MessageId = "id", From = "from", To = "to", MessageType = "image", Destination = "inbound", Tourney = tourney };
            _context.Messages.Add(message);
            _context.SaveChanges();
            var publish = (bool isPublished) => _service.UpdateMessage(new MessageDto() { Id = message.Id, MessageId = "id", MessageType = "image", IsPublished = isPublished }, tourney.Uid, _context);
            //Act & Assert
            publish(false);
            Assert.Empty(_push.Invocations);
            publish(true);
            publish(true);
            var sent = Assert.Single(_push.Invocations);
            Assert.Equal(tourney.Teams.Select(t => t.Id), sent.Arguments[0]);
            Assert.Equal($"{tourney.Uid}/gallery", sent.Arguments[4]);
        }

        [Fact]
        public async Task UpdateMessage_KeepsTheHiddenPhotosApart()
        {
            //Arrange
            var tourney = _service.Import(CreateTourney(), _context);
            var message = new Message() { MessageId = "id", From = "from", To = "to", MessageType = "image", Destination = "inbound", Tourney = tourney };
            _context.Messages.Add(message);
            _context.Users.Add(new User() { Login = "photo-admin", Password = "", Source = "", Role = "ADMIN" });
            _context.SaveChanges();
            var publish = (bool isPublished) => _service.UpdateMessage(new MessageDto() { Id = message.Id, MessageId = "id", MessageType = "image", IsPublished = isPublished }, tourney.Uid, _context);
            var count = async (string? login, bool waiting, bool hidden) => (await _cjoli.CreateGallery(tourney.Uid, 0, login, waiting, hidden, false, _context, CancellationToken.None)).Messages.Count;
            //Act & Assert
            Assert.Equal(1, await count("photo-admin", true, false));
            publish(true);
            publish(false);
            Assert.Equal(0, _service.CountWaitingPhotos(tourney.Uid, _context));
            Assert.Equal(0, await count("photo-admin", true, false));
            Assert.Equal(1, await count("photo-admin", false, true));
            Assert.Equal(0, await count("photo-admin", false, false));
            // only for the admins
            Assert.Equal(0, await count(null, false, true));
            // back in the gallery, without a second notification
            publish(true);
            Assert.Equal(1, await count(null, false, false));
            Assert.Equal(0, await count("photo-admin", false, true));
            Assert.Single(_push.Invocations);
        }

        [Fact]
        public async Task UploadImage_KeepsALargeAndASmallVersion()
        {
            //Arrange
            var tourney = _service.Import(CreateTourney(), _context);
            var saved = new Dictionary<string, int>();
            _storage.Setup(s => s.SaveBlob(It.IsAny<Stream>(), tourney.Uid, It.IsAny<string>(), It.IsAny<string>(), It.IsAny<string>()))
                .Callback((Stream data, string _, string name, string _, string _) => saved[name] = ImageFileInfo.Load(new MemoryStream(((MemoryStream)data).ToArray())).Frames[0].Width)
                .ReturnsAsync((Stream _, string _, string name, string _, string _) => name);
            var image = LogoServiceTest.CreatePng(2000, 1000);
            //Act
            await _messages.UploadImage(new MemoryStream(Convert.FromBase64String(image.Split(',')[1])), tourney.Uid, _context);
            //Assert
            var photo = _context.Messages.Single(m => m.Tourney == tourney);
            Assert.False(photo.IsPublished);
            Assert.Equal(1600, saved[photo.MediaUrl!]);
            Assert.Equal(600, saved[photo.ThumbUrl!]);
            Assert.Equal(photo.ThumbUrl, MessageService.GetThumbName(photo.MediaName!));
        }

        [Fact]
        public void PublishMessages_NotifiesOnceAndNotAfterAReport()
        {
            //Arrange
            var tourney = _service.Import(CreateTourney(), _context);
            var other = new Tourney() { Uid = "other", Name = "other" };
            var create = (Tourney t) => new Message() { MessageId = "id", From = "from", To = "to", MessageType = "image", Destination = "inbound", Tourney = t };
            Message[] messages = [create(tourney), create(tourney), create(other)];
            _context.Messages.AddRange(messages);
            _context.SaveChanges();
            var ids = messages.Select(m => m.Id).ToArray();
            //Act & Assert
            _service.PublishMessages(ids, tourney.Uid, _context);
            Assert.Equal([true, true, false], messages.Select(m => m.IsPublished));
            Assert.Single(_push.Invocations);

            _messages.ReportPhoto(tourney.Uid, ids[0], _context);
            Assert.False(messages[0].IsPublished);
            // already hidden, or in another tourney
            Assert.Throws<NotFoundException>(() => _messages.ReportPhoto(tourney.Uid, ids[0], _context));
            Assert.Throws<NotFoundException>(() => _messages.ReportPhoto(other.Uid, ids[1], _context));

            _service.PublishMessages(ids, tourney.Uid, _context);
            Assert.True(messages[0].IsPublished);
            Assert.Single(_push.Invocations);
        }
    }
}
