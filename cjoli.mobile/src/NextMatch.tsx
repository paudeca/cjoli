import dayjs from "dayjs";
import { StyleSheet, Text, View } from "react-native";
import type { Tourney } from "../../cjoli.client/src/models";
import { getUpcomingMatches, isLiveMatch, isTeamMatch } from "./matches";
import { MatchCard } from "./MatchList";
import type { GetTeam } from "./ranking";
import { useTheme } from "./ThemeContext";

const NextMatch = ({
  tourney,
  getTeam,
}: {
  tourney: Tourney;
  getTeam: GetTeam;
}) => {
  const { onPrimary } = useTheme();
  const upcoming = getUpcomingMatches(tourney);
  const match = upcoming.find((m) => isTeamMatch(m, getTeam));
  // the teams of the last phases are known late
  if (!match) {
    return upcoming.length > 0 ? (
      <Text style={[styles.text, { color: onPrimary }]}>
        Prochain match pas encore connu.
      </Text>
    ) : null;
  }
  const day = dayjs(match.time);
  const date = day.isSame(dayjs(), "day")
    ? "aujourd'hui"
    : day.format("dddd D MMMM");
  return (
    <View style={{ gap: 8 }}>
      <Text accessibilityRole="header" style={[styles.title, { color: onPrimary }]}>
        {isLiveMatch(match) ? "Match en cours" : `Prochain match · ${date}`}
      </Text>
      <MatchCard
        match={match}
        squadName={
          tourney.phases
            .flatMap((phase) => phase.squads)
            .find((squad) => squad.id == match.squadId)?.name
        }
        getTeam={getTeam}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  title: { fontSize: 18, fontWeight: "bold" },
  text: { fontWeight: "600" },
});

export default NextMatch;
