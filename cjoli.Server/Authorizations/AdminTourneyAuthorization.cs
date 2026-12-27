using cjoli.Server.Extensions;
using Microsoft.AspNetCore.Authorization;

namespace cjoli.Server.Authorizations
{
    public class AdminTourneyAuthorizationHandler : AuthorizationHandler<AdminTourneyRequirement, HttpContext>
    {
        protected override Task HandleRequirementAsync(AuthorizationHandlerContext context, AdminTourneyRequirement requirement, HttpContext resource)
        {
            var uid = resource.GetRouteValue("uuid") ?? resource.GetRouteValue("uid");
            if (context.User.CanEditTourney(uid as string))
            {
                context.Succeed(requirement);
            }
            return Task.CompletedTask;
        }
    }

    public class AdminTourneyRequirement : IAuthorizationRequirement { }
}
