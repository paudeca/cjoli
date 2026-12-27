using cjoli.Server.Authorizations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using System.Security.Claims;

namespace cjoli.Server_Tests.Authorizations
{
    public class AdminTourneyAuthorizationTest
    {
        [Theory]
        [InlineData("ADMIN", "uid", "t1", true)]
        [InlineData("ADMIN_t1", "uid", "t1", true)]
        [InlineData("ADMIN_t1", "uuid", "t1", true)]
        [InlineData("ADMIN_t1", "uid", "t2", false)]
        [InlineData("ADMIN_LOCAL", "uid", "t1", false)]
        [InlineData("AGENT", "uid", "t1", false)]
        public async Task EditTourney(string role, string routeKey, string uid, bool expected)
        {
            //Arrange
            var http = new DefaultHttpContext();
            http.Request.RouteValues[routeKey] = uid;
            var user = new ClaimsPrincipal(new ClaimsIdentity([new Claim(ClaimTypes.Role, role)], "test"));
            var context = new AuthorizationHandlerContext([new AdminTourneyRequirement()], user, http);
            //Act
            await new AdminTourneyAuthorizationHandler().HandleAsync(context);
            //Assert
            Assert.Equal(expected, context.HasSucceeded);
        }
    }
}
