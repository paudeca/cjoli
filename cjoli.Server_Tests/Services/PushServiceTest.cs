using cjoli.Server.Services;

namespace cjoli.Server_Tests.Services
{
    public class PushServiceTest
    {
        [Theory]
        [InlineData("Le match commence · Piste 1", "nl", "De wedstrijd begint · Piste 1")]
        [InlineData("Match terminé", "en", "Match finished")]
        [InlineData("Nouvelle photo", "fr", "Nouvelle photo")]
        [InlineData("Les Crosses du Nord 2 - 1 Rouen", "nl", "Les Crosses du Nord 2 - 1 Rouen")]
        public void Translate_KeepsTheRest(string text, string language, string expected)
        {
            Assert.Equal(expected, PushService.Translate(text, language));
        }

        [Fact]
        public void GetTopic_FrenchKeepsTheFirstName()
        {
            Assert.Equal("team-6", PushService.GetTopic(6, "fr"));
            Assert.Equal("team-6-nl", PushService.GetTopic(6, "nl"));
            Assert.Equal(8, PushService.LANGUAGES.Count());
        }
    }
}
