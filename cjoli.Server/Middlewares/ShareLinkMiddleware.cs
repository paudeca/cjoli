using cjoli.Server.Models;
using cjoli.Server.Services;
using System.Security.Claims;

namespace cjoli.Server.Middlewares
{
    // gives the roles of the shared links, read again at each request: a revoked link stops at once
    public class ShareLinkMiddleware : IMiddleware
    {
        private readonly ShareService _shareService;
        private readonly CJoliContext _context;

        public ShareLinkMiddleware(ShareService shareService, CJoliContext context)
        {
            _shareService = shareService;
            _context = context;
        }

        public async Task InvokeAsync(HttpContext http, RequestDelegate next)
        {
            var tokens = http.Request.Headers["CJoli-Links"].ToString();
            if (tokens != "")
            {
                var roles = await _shareService.GetRoles(tokens.Split(','), _context, http.RequestAborted);
                // no authentication type: the visitor is still a guest
                http.User.AddIdentity(new ClaimsIdentity(roles.Select(r => new Claim(ClaimTypes.Role, r))));
            }
            await next(http);
        }
    }
}
