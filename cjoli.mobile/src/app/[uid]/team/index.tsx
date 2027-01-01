import { useLocalSearchParams, useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { t } from "../../../i18n";
import RankingPage, { type RankingViewProps } from "../../../RankingPage";
import TeamPicker from "../../../TeamPicker";
import { useTheme } from "../../../ThemeContext";

const ChooseTeam = ({ ranking, saveMyTeam }: RankingViewProps) => {
  const { card } = useTheme();
  const router = useRouter();
  return (
    <View style={[styles.card, card]}>
      <Text>{t("chooseTeamHelp")}</Text>
      <TeamPicker
        ranking={ranking}
        onSelect={(teamId) => {
          saveMyTeam(teamId);
          router.replace({
            pathname: "/[uid]/team/[teamId]",
            params: { uid: ranking.tourney.uid, teamId },
          });
        }}
      />
    </View>
  );
};

// my team, before it is chosen
const ChooseTeamScreen = () => {
  const { uid } = useLocalSearchParams<{ uid: string }>();
  return (
    <RankingPage uid={uid} title={t("myTeam")}>
      {(props) => <ChooseTeam {...props} />}
    </RankingPage>
  );
};

const styles = StyleSheet.create({
  card: { backgroundColor: "white", borderRadius: 12, gap: 8, padding: 12 },
});

export default ChooseTeamScreen;
