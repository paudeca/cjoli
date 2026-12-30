using cjoli.Server.Models;

namespace cjoli.Server.Services
{
    // validates the scores given by only one team, once the other had time to answer
    public class ScoreHostedService : BackgroundService
    {
        private readonly IServiceProvider _service;
        private readonly ShareService _shareService;
        private readonly ILogger<ScoreHostedService> _logger;

        public ScoreHostedService(IServiceProvider service, ShareService shareService, ILogger<ScoreHostedService> logger)
        {
            _service = service;
            _shareService = shareService;
            _logger = logger;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            while (!stoppingToken.IsCancellationRequested)
            {
                // no useless query: it would keep the serverless database awake
                if (_shareService.HasWaitingScores)
                {
                    try
                    {
                        using var scope = _service.CreateScope();
                        await _shareService.ValidateScores(scope.ServiceProvider.GetRequiredService<CJoliContext>(), stoppingToken);
                    }
                    // a webhook too slow is also an OperationCanceledException: it would stop the whole server
                    catch (Exception e) when (!stoppingToken.IsCancellationRequested)
                    {
                        _logger.LogError(e, "Unable to validate the scores");
                    }
                }
                await Task.Delay(30 * 1000, stoppingToken);
            }
        }
    }
}
