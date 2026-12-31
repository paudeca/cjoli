using cjoli.Server.Models;

namespace cjoli.Server.Services
{
    // reminds the matches to the phones which follow their teams
    public class ReminderHostedService : BackgroundService
    {
        private readonly IServiceProvider _service;
        private readonly CJoliService _cjoliService;
        private readonly ILogger<ReminderHostedService> _logger;

        public ReminderHostedService(IServiceProvider service, CJoliService cjoliService, ILogger<ReminderHostedService> logger)
        {
            _service = service;
            _cjoliService = cjoliService;
            _logger = logger;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    using var scope = _service.CreateScope();
                    await _cjoliService.SendReminders(scope.ServiceProvider.GetRequiredService<CJoliContext>(), stoppingToken);
                }
                // an error here would stop the whole server
                catch (Exception e) when (!stoppingToken.IsCancellationRequested)
                {
                    _logger.LogError(e, "Unable to remind the matches");
                }
                await Task.Delay(30 * 1000, stoppingToken);
            }
        }
    }
}
