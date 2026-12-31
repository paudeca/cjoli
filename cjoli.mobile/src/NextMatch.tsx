import dayjs from "dayjs";
import { StyleSheet, Text, View } from "react-native";
import type { Match, Tourney } from "../../cjoli.client/src/models";
import { getDayFormat, t } from "./i18n";
import {
  getLastMatch,
  getUpcomingMatches,
  isLiveMatch,
  isTeamMatch,
} from "./matches";
import { MatchCard } from "./MatchList";
import type { GetTeam } from "./ranking";
import { useTheme } from "./ThemeContext";

interface NextMatchProps {
  tourney: Tourney;
  getTeam: GetTeam;
}

const TeamMatch = ({
  label,
  match,
  tourney,
  getTeam,
}: NextMatchProps & { label: string; match: Match }) => {
  const { onPrimary } = useTheme();
  const day = dayjs(match.time);
  const date = day.isSame(dayjs(), "day")
    ? t("today")
    : day.format(`dddd ${getDayFormat()}`);
  return (
    <View style={{ gap: 8 }}>
      <Text
        accessibilityRole="header"
        style={[styles.title, { color: onPrimary }]}
      >
        {isLiveMatch(match) ? t("matchLive") : `${label} · ${date}`}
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

// the next and the last match of my team, in any phase
const NextMatch = (props: NextMatchProps) => {
  const { tourney, getTeam } = props;
  const { onPrimary } = useTheme();
  const upcoming = getUpcomingMatches(tourney);
  const match = upcoming.find((m) => isTeamMatch(m, getTeam));
  const lastMatch = getLastMatch(tourney, getTeam);
  return (
    <>
      {match && <TeamMatch label={t("nextMatch")} match={match} {...props} />}
      {/* the teams of the last phases are known late */}
      {!match && upcoming.length > 0 && (
        <Text style={[styles.text, { color: onPrimary }]}>
          {t("nextUnknown")}
        </Text>
      )}
      {lastMatch && (
        <TeamMatch label={t("lastMatch")} match={lastMatch} {...props} />
      )}
    </>
  );
};

const styles = StyleSheet.create({
  title: { fontSize: 18, fontWeight: "bold" },
  text: { fontWeight: "600" },
});

export default NextMatch;
