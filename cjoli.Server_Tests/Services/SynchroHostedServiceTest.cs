using cjoli.Server.Models;
using cjoli.Server.Services;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Moq;

namespace cjoli.Server_Tests.Services
{
    public class SynchroHostedServiceTest
    {
        [Fact]
        public async Task DatabaseDown_KeepsServerRunning()
        {
            // no table: every query fails, like a paused database
            using var connection = new SqliteConnection("Filename=:memory:");
            connection.Open();
            var failures = new SemaphoreSlim(0);
            var logger = new Mock<ILogger<SynchroHostedService>>();
            logger.Setup(l => l.Log(LogLevel.Error, It.IsAny<EventId>(), It.IsAny<It.IsAnyType>(), It.IsAny<Exception>(), It.IsAny<Func<It.IsAnyType, Exception?, string>>()))
                .Callback(() => failures.Release());

            using var host = new HostBuilder().ConfigureServices(services =>
            {
                services.AddDbContext<CJoliContext>(options => options.UseSqlite(connection));
                services.AddHostedService(p => new SynchroHostedService(p, logger.Object, new ConfigurationBuilder().Build(), null!, null!, null!)
                {
                    RetryDelay = TimeSpan.FromMilliseconds(10)
                });
            }).Build();
            await host.StartAsync();

            // the second failure proves the retry
            Assert.True(await failures.WaitAsync(TimeSpan.FromSeconds(30)));
            Assert.True(await failures.WaitAsync(TimeSpan.FromSeconds(30)));
            Assert.False(host.Services.GetRequiredService<IHostApplicationLifetime>().ApplicationStopping.IsCancellationRequested);

            await host.StopAsync();
        }
    }
}
