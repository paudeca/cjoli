
using cjoli.Server.Models;
using Microsoft.Extensions.Caching.Memory;

namespace cjoli.Server.Services
{
    public class SynchroHostedService : BackgroundService
    {
        private readonly IServiceProvider _service;
        private readonly ILogger<SynchroHostedService> _logger;
        private readonly IConfiguration _configuration;
        private readonly IMemoryCache _memoryCache;
        private readonly ServerService _serverService;
        private readonly SynchroService _synchroService;

        public TimeSpan RetryDelay { get; set; } = TimeSpan.FromMinutes(1);

        private Dictionary<string, CancellationTokenSource> _threads = new Dictionary<string, CancellationTokenSource>();

        public SynchroHostedService(IServiceProvider service, ILogger<SynchroHostedService> logger, IConfiguration configuration, IMemoryCache memoryCache, ServerService serverService, SynchroService synchroService)
        {
            _service = service;
            _logger = logger;
            _configuration = configuration;
            _memoryCache = memoryCache;
            _serverService = serverService;
            _synchroService = synchroService;
        }


        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            var uids = await GetTourneys(stoppingToken);

            _threads = uids.ToDictionary(uid => uid, uid =>
            {
                CancellationTokenSource source = new CancellationTokenSource();
                var thread = CreateThread(uid, source.Token);
                thread.Start();
                return source;
            });

            while (!stoppingToken.IsCancellationRequested)
            {
                await Task.Delay(60 * 60 * 1000, stoppingToken);
            }

            return;

        }

        private async Task<List<string>> GetTourneys(CancellationToken stoppingToken)
        {
            while (true)
            {
                try
                {
                    using var scope = _service.CreateScope();
                    var context = scope.ServiceProvider.GetRequiredService<CJoliContext>();
                    return context.Tourneys.Where(t => t.Tournify != null && t.EndTime >= DateTime.Now).Select(t => t.Uid).ToList();
                }
                // an error here would stop the whole server: the database can be paused until next month
                catch (Exception e)
                {
                    _logger.LogError(e, "Unable to read the tourneys to synchronize, next try in {Delay}", RetryDelay);
                }
                await Task.Delay(RetryDelay, stoppingToken);
            }
        }

        private Thread CreateThread(string uid, CancellationToken stoppingToken)
        {
            var thread = new Thread(new ThreadStart(async () =>
            {
                while (!stoppingToken.IsCancellationRequested)
                {
                    try
                    {
                        using var scope = _service.CreateScope();
                        var context = scope.ServiceProvider.GetService<CJoliContext>()!;
                        await _synchroService.Synchro(uid, context, stoppingToken);
                        return;
                    }
                    // nothing catches it above this thread: it would stop the whole server
                    catch (Exception)
                    {
                        // already logged with its details
                        _logger.LogWarning("No synchro for {Uid}, next try in one minute", uid);
                    }
                    await Task.Delay(60 * 1000);
                }
            }));
            return thread;
        }

    }
}
