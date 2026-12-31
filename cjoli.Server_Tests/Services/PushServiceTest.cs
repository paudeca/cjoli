using cjoli.Server.Services;

namespace cjoli.Server_Tests.Services
{
    public class PushServiceTest
    {
        [Theory]
        [InlineData("Le match commence · Piste 1", "nl", "De wedstrijd begint · Piste 1")]
        [InlineData("Match terminé", "en", "Match finished")]
        [InlineData("Nouvelle photo", "fr", "Nouvelle photo")]
        [InlineData("But ! · Rouen 1 - 0 Tours", "en", "Goal! · Rouen 1 - 0 Tours")]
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

        [Fact]
        public void GetCondition_NotTwiceToTheSamePhone()
        {
            Assert.Equal("'team-6' in topics || 'team-7' in topics", PushService.GetCondition([6, 7], "fr", PushService.TEAM_TOPIC, null));
            Assert.Equal("('goals-6-nl' in topics) && !('goals-7-nl' in topics)", PushService.GetCondition([6], "nl", PushService.GOALS_TOPIC, 7));
        }
    }
}
