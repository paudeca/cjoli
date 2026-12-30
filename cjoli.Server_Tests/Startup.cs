using cjoli.Server.Dtos;
using cjoli.Server.Models;
using cjoli.Server.Services;
using cjoli.Server_Tests.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;
using OpenAI.Chat;

namespace cjoli.Server_Tests
{
    public class Startup
    {
        public void ConfigureServices(IServiceCollection services)
        {
            services.AddDataProtection();
            //services.AddMemoryCache();
            services.AddSingleton<IMemoryCache, MemoryCache>();
            services.AddSingleton<CJoliService>();
            services.AddSingleton<EstimateService>();
            services.AddSingleton<UserService>();
            services.AddSingleton<SettingService>();
            services.AddSingleton<ShareService>();
            services.AddSingleton<AIService>();
            services.AddSingleton<ServerService>();
            services.AddSingleton<StorageService>();
            var push = new Mock<PushService>(new ConfigurationBuilder().Build(), NullLogger<PushService>.Instance);
            services.AddSingleton(push);
            services.AddSingleton(push.Object);
            services.AddSingleton<SynchroService>();

            services.AddApplicationInsightsTelemetryWorkerService();


            var chatClient = new Mock<ChatClient>();
            services.AddSingleton(chatClient);
            services.AddSingleton(chatClient.Object);

            var fixture = new DatabaseFixture();

            services.AddDbContextPool<CJoliContext>(options =>
            {
                options.UseSqlite(fixture._connection);
            });

            var config = new ConfigurationBuilder()
                .AddInMemoryCollection(initialData: [
                    KeyValuePair.Create<string, string?>("JwtKey", "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx-xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"),
                    KeyValuePair.Create<string, string?>("ConnectionStrings:AzureStorage", "UseDevelopmentStorage=true"),
                    KeyValuePair.Create<string, string?>("Source", ""), // like CreateUser
                    KeyValuePair.Create<string, string?>("IsTesting", "true")
                 ])
                .Build();
            services.AddSingleton<IConfiguration>(config);

            var context = services.BuildServiceProvider().GetService<CJoliContext>();
            if (context == null)
            {
                throw new Exception("unable to create context");
            }
            context.Database.EnsureCreated();

        }

    }
}
