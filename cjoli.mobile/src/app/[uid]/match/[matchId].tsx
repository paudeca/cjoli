import { router, useLocalSearchParams } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import type { Match, Ranking } from "../../../../../cjoli.client/src/models";
import EventActions from "../../../EventActions";
import { t } from "../../../i18n";
import MainButton from "../../../MainButton";
import MatchForecasts from "../../../MatchForecasts";
import { getShareText, getWinnerNote, isLiveMatch } from "../../../matches";
import {
  EVENT_ICONS,
  getEventDetails,
  getEventTeam,
  getEventTitle,
  getTimeline,
} from "../../../matchSheet";
import { getAllSquads, getComparison, type GetTeam } from "../../../ranking";
import RankingPage from "../../../RankingPage";
import ScoreBoard from "../../../ScoreBoard";
import ScoringCard from "../../../ScoringCard";
import ShareButton from "../../../ShareButton";
import { useTheme } from "../../../ThemeContext";
import { useRights } from "../../../useScoring";

interface MatchSheetProps {
  ranking: Ranking;
  match: Match;
  getTeam: GetTeam;
}

const BeforeMatch = ({ rows }: { rows: [string, string, string][] }) => {
  const { card } = useTheme();
  if (rows.length == 0) return null;
  return (
    <View style={[styles.card, card]}>
      <Text accessibilityRole="header" style={styles.title}>
        {t("beforeMatch")}
      </Text>
      {rows.map(([a, label, b]) => (
        <View
          key={label}
          accessible
          accessibilityLabel={`${label} : ${a}, ${b}`}
          style={styles.line}
        >
          <Text style={styles.value}>{a}</Text>
          <Text style={styles.label}>{label}</Text>
          <Text style={styles.value}>{b}</Text>
        </View>
      ))}
    </View>
  );
};

// each team on its side, the minute in the middle
const Timeline = ({
  ranking: { tourney },
  match,
  getTeam,
}: MatchSheetProps) => {
  const { card } = useTheme();
  const { canScore } = useRights(tourney);
  const canEdit = canScore && (!match.done || !!tourney.tournify);
  const lines = getTimeline(match);
  if (lines.length == 0) return null;
  return (
    <View style={[styles.card, card]}>
      <Text accessibilityRole="header" style={styles.title}>
        {t("timeline")}
      </Text>
      {lines.map(({ event, score }) => {
        const { id, team, minute, type } = event;
        const details = getEventDetails(tourney, match, event, getTeam);
        const title = getEventTitle(event);
        const textAlign =
          team == "A" ? "right" : team == "B" ? "left" : "center";
        const content = (
          <>
            <Text style={[styles.eventTitle, { textAlign }]}>
              {`${EVENT_ICONS[type]} ${title}`}
              {!!score && `  ${score}`}
            </Text>
            {!!details && (
              <Text style={[styles.details, { textAlign }]}>{details}</Text>
            )}
          </>
        );
        return (
          <View key={id} style={styles.event}>
            <View
              accessible
              accessibilityLabel={[
                t("minutes", { count: minute }),
                title,
                getEventTeam(match, event, getTeam),
                score,
                details,
              ]
                .filter(Boolean)
                .join(", ")}
            >
              <View style={styles.line}>
                <View style={styles.side}>{team == "A" && content}</View>
                <Text style={styles.minute}>{minute}&apos;</Text>
                <View style={styles.side}>{team == "B" && content}</View>
              </View>
              {!team && content}
            </View>
            {canEdit && (
              <EventActions
                tourney={tourney}
                match={match}
                event={event}
                team={
                  team &&
                  getTeam(team == "A" ? match.positionIdA : match.positionIdB)
                }
              />
            )}
          </View>
        );
      })}
    </View>
  );
};

const MatchSheet = (props: MatchSheetProps) => {
  const { ranking, match, getTeam } = props;
  const { tourney } = ranking;
  const { onPrimary } = useTheme();
  const winnerNote = getWinnerNote(match, getTeam);
  const teamIdA = getTeam(match.positionIdA).id;
  const teamIdB = getTeam(match.positionIdB).id;
  return (
    <>
      <ShareButton
        text={`${getShareText(match, getTeam)}\n${tourney.name}`}
        path={`${tourney.uid}/match/${match.id}`}
      />
      <ScoreBoard
        match={match}
        squadName={
          getAllSquads(tourney).find((squad) => squad.id == match.squadId)?.name
        }
        teamA={getTeam(match.positionIdA)}
        teamB={getTeam(match.positionIdB)}
      />
      {!!winnerNote && (
        <Text style={[styles.winner, { color: onPrimary }]}>{winnerNote}</Text>
      )}
      <ScoringCard {...props} />
      {!match.done && !isLiveMatch(match) && (
        <BeforeMatch rows={getComparison(ranking, match, getTeam)} />
      )}
      {!!teamIdA && !!teamIdB && (
        <MainButton
          label={t("compareTeams")}
          isOutline
          onPress={() =>
            router.push({
              pathname: "/[uid]/team/[teamId]",
              params: { uid: tourney.uid, teamId: teamIdA, other: teamIdB },
            })
          }
        />
      )}
      <MatchForecasts uid={tourney.uid} match={match} getTeam={getTeam} />
      <Timeline {...props} />
    </>
  );
};

const MatchScreen = () => {
  const { uid, matchId } = useLocalSearchParams<{
    uid: string;
    matchId: string;
  }>();
  return (
    <RankingPage uid={uid} title={t("sheet")}>
      {({ ranking, getTeam }) => {
        const match = ranking.tourney.phases
          .flatMap((phase) => phase.squads)
          .flatMap((squad) => squad.matches)
          .find((m) => m.id == Number(matchId));
        return match ? (
          <MatchSheet ranking={ranking} match={match} getTeam={getTeam} />
        ) : (
          <View style={styles.card}>
            <Text>{t("matchNotFound")}</Text>
          </View>
        );
      }}
    </RankingPage>
  );
};

const styles = StyleSheet.create({
  title: { fontSize: 18, fontWeight: "bold" },
  card: { backgroundColor: "white", borderRadius: 12, padding: 12 },
  winner: { fontWeight: "600", textAlign: "center" },
  line: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    paddingVertical: 6,
  },
  value: { flex: 1, fontWeight: "600", textAlign: "center" },
  label: { color: "#4b5563", flex: 1, textAlign: "center" },
  event: {
    borderColor: "#d1d5db",
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingVertical: 4,
  },
  side: { flex: 1 },
  minute: { fontWeight: "bold", minWidth: 32, textAlign: "center" },
  eventTitle: { fontWeight: "600" },
  details: { color: "#4b5563" },
});

export default MatchScreen;
