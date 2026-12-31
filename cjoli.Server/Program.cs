using OpenAI.Chat;
using cjoli.Server.Models;
using cjoli.Server.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using Serilog.Sinks.Datadog.Logs;
using Serilog;
using System.Text;
using Serilog.Exceptions;
using cjoli.Server.Exceptions;
using cjoli.Server.Extensions;
using cjoli.Server.Middlewares;
using Serilog.Enrichers.Sensitive;
using cjoli.Server.Authorizations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.HttpOverrides;
using System.Threading.RateLimiting;
using Twilio.AspNet.Core;
using PhotoSauce.MagicScaler;
using PhotoSauce.NativeCodecs.Libpng;
using PhotoSauce.NativeCodecs.Libjpeg;


var builder = WebApplication.CreateBuilder(args);

// App Service passes the reference itself, a public text, when it can't read the Key Vault: never sign tokens with it
if (builder.Configuration["JwtKey"]?.StartsWith("@Microsoft.KeyVault(") == true)
{
    throw new InvalidOperationException("JwtKey could not be read from the Key Vault");
}

// Add services to the container.
builder.Services.AddAuthentication(opt =>
{
    opt.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    opt.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
    opt.DefaultScheme = JwtBearerDefaults.AuthenticationScheme;
}).AddJwtBearer(opt =>
{
    opt.SaveToken = true;
    opt.TokenValidationParameters = new TokenValidationParameters
    {
        ValidIssuer = builder.Configuration["Jwt:Issuer"],
        ValidAudience = builder.Configuration["Jwt:Audience"],
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(builder.Configuration["JwtKey"] ?? "")),
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true
    };
});
builder.Services.AddAuthorization(opt =>
{
    opt.AddPolicy("IsRootAdmin", policy =>
    {
        policy.RequireRole("ADMIN");
    });
    opt.AddPolicy("IsAdmin", policy =>
    {
        policy.RequireRole("ADMIN", "ADMIN_LOCAL");
    });
    opt.AddPolicy("EditTourney", policy =>
    {
        policy.AddRequirements(new AdminTourneyRequirement());
    });
    // the admins, and the shared links
    opt.AddPolicy("ScoreTourney", policy => policy.RequireAssertion(ctx =>
        ctx.Resource is HttpContext http && ctx.User.CanScoreTourney(http.GetRouteValue("uuid") as string)));
    opt.AddPolicy("EditTeam", policy => policy.RequireAssertion(ctx =>
        ctx.Resource is HttpContext http && ctx.User.CanEditTeam(http.GetRouteValue("uuid") as string, http.GetRouteValue("teamId"))));
    // a connected user saves a forecast
    opt.AddPolicy("SaveMatch", policy => policy.RequireAssertion(ctx =>
        ctx.User.Identity?.IsAuthenticated == true || (ctx.Resource is HttpContext http && ctx.User.CanScoreTourney(http.GetRouteValue("uuid") as string))));
});

builder.Services
    .AddApplicationInsightsTelemetryWorkerService();

builder.Services.AddControllers();
builder.Services.AddCors(opt => opt.AddDefaultPolicy(b => b.AllowAnyOrigin().AllowAnyMethod().AllowAnyHeader()));
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        In = ParameterLocation.Header,
        Description = "Please insert JWT with Bearer into field",
        Name = "Authorization",
        Type = SecuritySchemeType.ApiKey
    });
    c.AddSecurityRequirement(new OpenApiSecurityRequirement {
   {
     new OpenApiSecurityScheme
     {
       Reference = new OpenApiReference
       {
         Type = ReferenceType.SecurityScheme,
         Id = "Bearer"
       }
      },
      new string[] { }
    }
  });
});
// Azure App Service terminates TLS: restore the real scheme (Twilio signature) and client IP (rate limit)
builder.Services.Configure<ForwardedHeadersOptions>(opt =>
{
    opt.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
    opt.KnownIPNetworks.Clear();
    opt.KnownProxies.Clear();
});
builder.Services.AddTwilioRequestValidation((_, opt) => opt.AuthToken = builder.Configuration["TwilioAuthToken"]!);
builder.Services.AddRateLimiter(opt =>
{
    opt.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    // shortcut: 30/min per IP, shared by everyone on the rink's wifi, raise it if visitors get 429
    opt.AddPolicy("public", ctx => RateLimitPartition.GetFixedWindowLimiter(
        ctx.Connection.RemoteIpAddress?.ToString() ?? "",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 30, Window = TimeSpan.FromMinutes(1) }));
    // a parent uses it twice to start playing. Years are still needed to guess the code of a player
    opt.AddPolicy("login", ctx => RateLimitPartition.GetFixedWindowLimiter(
        ctx.Connection.RemoteIpAddress?.ToString() ?? "",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 60, Window = TimeSpan.FromMinutes(1) }));
    // apart from "public": the simulations must not block the photos nor the assistant
    opt.AddPolicy("simulation", ctx => RateLimitPartition.GetFixedWindowLimiter(
        ctx.Connection.RemoteIpAddress?.ToString() ?? "",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 60, Window = TimeSpan.FromMinutes(1) }));
    // nobody can hide the whole gallery alone
    opt.AddPolicy("report", ctx => RateLimitPartition.GetFixedWindowLimiter(
        ctx.Connection.RemoteIpAddress?.ToString() ?? "",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 5, Window = TimeSpan.FromHours(1) }));
});
builder.Services.AddDataProtection();
builder.Services.AddMemoryCache(opt =>
{
    //opt.SizeLimit = 1024;
});


builder.Services.AddSingleton<CJoliService>();
builder.Services.AddSingleton<ShareService>();
builder.Services.AddSingleton<SettingService>();
builder.Services.AddSingleton<UserService>();
builder.Services.AddSingleton<EstimateService>();
builder.Services.AddSingleton<AIService>();
builder.Services.AddSingleton<ServerService>();
builder.Services.AddSingleton<MessageService>();
builder.Services.AddSingleton<TwilioService>();
builder.Services.AddSingleton<StorageService>();
builder.Services.AddSingleton<PushService>();
builder.Services.AddSingleton<LogoService>();
builder.Services.AddSingleton<SynchroService>();
builder.Services.AddSingleton(new ChatClient("gpt-6-luna", builder.Configuration["OpenAIKey"]!));
builder.Services.AddSingleton<LoggerMiddleware>();
builder.Services.AddSingleton<CancellationMiddleware>();
builder.Services.AddScoped<ShareLinkMiddleware>();

builder.Services.AddSingleton<IAuthorizationHandler, AdminTourneyAuthorizationHandler>();

builder.Services.AddHostedService<SynchroHostedService>();
builder.Services.AddHostedService<MetricHostedService>();
builder.Services.AddHostedService<ScoreHostedService>();
builder.Services.AddHostedService<ReminderHostedService>();

builder.Services.AddDbContextPool<CJoliContext>(options =>
{
    var cnx = builder.Configuration.GetConnectionString("DefaultConnection");
    // retry: Azure SQL serverless auto-pauses, first connection after a pause can fail
    options.UseSqlServer(cnx, o => o.UseQuerySplittingBehavior(QuerySplittingBehavior.SplitQuery).EnableRetryOnFailure());
}
);

builder.Services.AddLogging(configure =>
{
    var logger = new LoggerConfiguration()
    .Enrich.WithExceptionDetails()
    .Enrich.FromLogContext()
    .Enrich.WithSensitiveDataMasking(opt =>
    {
        opt.MaskProperties.Add("Password");
    })
    .WriteTo.DatadogLogs(builder.Configuration["DatadogKey"],
        configuration: new DatadogConfiguration() { Url = "https://http-intake.logs.datadoghq.eu" },
        service: "server",
        host: builder.Configuration["Source"])
    .MinimumLevel.Debug()
    .Filter.ByIncludingOnly("SourceContext like 'cjoli%' OR SourceContext='Microsoft.AspNetCore.Hosting.Diagnostics'")
    .CreateLogger();
    configure.AddSerilog(logger);
});

builder.Services.AddExceptionHandler<LoggerExceptionHandler>();
builder.Services.AddProblemDetails();

var app = builder.Build();

app.UseForwardedHeaders();
app.UseDefaultFiles();
app.UseCors();
app.UseStaticFiles();
app.UseExceptionHandler();

app.UseWebSockets();
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}


// Configure the HTTP request pipeline.
app.UseHttpsRedirection();

app.UseAuthentication();
app.UseMiddleware<ShareLinkMiddleware>();
app.UseAuthorization();
app.UseRateLimiter();
app.UseMiddleware<LoggerMiddleware>();
app.UseMiddleware<CancellationMiddleware>();


app.MapControllers();

app.MapFallbackToFile("/index.html");

CodecManager.Configure(c =>
{
    c.UseLibpng();
    c.UseLibjpeg();
});


app.Run();
