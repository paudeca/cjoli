import { useLocalSearchParams, useRouter } from "expo-router";
import { Pressable, StyleSheet } from "react-native";
import { t } from "./i18n";
import type { TeamInfo } from "./ranking";
import TeamName from "./TeamName";

// the name of a team opens its page
const TeamLink = ({ team, isBig }: { team: TeamInfo; isBig?: boolean }) => {
  const router = useRouter();
  const { uid } = useLocalSearchParams<{ uid: string }>();
  const teamId = team.id;
  return (
    <Pressable
      // a position without a known team has no page
      disabled={!teamId}
      accessibilityRole={teamId ? "button" : undefined}
      accessibilityLabel={
        teamId ? t("teamPageOf", { team: team.name }) : undefined
      }
      style={styles.link}
      onPress={() =>
        teamId &&
        router.push({
          pathname: "/[uid]/team/[teamId]",
          params: { uid, teamId },
        })
      }
    >
      <TeamName team={team} hideStar isBig={isBig} />
    </Pressable>
  );
};

const styles = StyleSheet.create({
  link: { flex: 1, flexDirection: "row", minHeight: 44 },
});

export default TeamLink;
