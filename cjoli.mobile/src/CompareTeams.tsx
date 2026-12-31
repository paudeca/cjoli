import dayjs from "dayjs";
import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import type { Ranking } from "../../cjoli.client/src/models";
import {
  getComparedMatches,
  getComparedStats,
  getLeader,
  type Period,
  type TeamResult,
} from "./compare";
import { t } from "./i18n";
import { getAllSquads, type GetTeam, type TeamInfo } from "./ranking";
import { RESULT_COLORS } from "./ScoreBadge";
import TeamName from "./TeamName";
import { useTheme } from "./ThemeContext";

// not the colors of the clubs: two red ones could not be told apart
const COLORS = ["#f0997b", "#85b7eb"];

const getResults = () => ({
  win: { label: t("winShort"), name: t("win") },
  draw: { label: t("drawShort"), name: t("draw") },
  loss: { label: t("lossShort"), name: t("loss") },
});

const Card = ({ title, children }: { title: string; children: ReactNode }) => (
  <View style={[styles.card, useTheme().card]}>
    <Text accessibilityRole="header" style={styles.title}>
      {title}
    </Text>
    {children}
  </View>
);

const Teams = ({ teams }: { teams: TeamInfo[] }) => (
  <View style={styles.teams}>
    {teams.map((team, i) => (
      <View key={team.id} style={[styles.team, { borderColor: COLORS[i] }]}>
        <TeamName team={team} />
      </View>
    ))}
  </View>
);

const Form = ({ results }: { results: TeamResult[] }) => (
  <View
    accessible
    accessibilityLabel={results
      .map((r) => getResults()[r.result].name)
      .join(", ")}
    style={styles.form}
  >
    {results.map(({ match, result }) => (
      <Text key={match.id} style={[styles.badge, RESULT_COLORS[result]]}>
        {getResults()[result].label}
      </Text>
    ))}
  </View>
);

const Scores = ({ results }: { results: TeamResult[] }) => (
  <View style={styles.side}>
    {results.map(({ match, result, label }) => (
      <Text
        key={match.id}
        accessibilityLabel={`${getResults()[result].name} ${label}`}
        style={[styles.badge, styles.score, RESULT_COLORS[result]]}
      >
        {label}
      </Text>
    ))}
  </View>
);

interface CompareTeamsProps {
  ranking: Ranking;
  teams: [TeamInfo, TeamInfo];
  period: Period;
  getTeam: GetTeam;
  getTeamById: (teamId: number) => TeamInfo | undefined;
}

const Matches = ({
  ranking: { tourney },
  teams,
  getTeam,
  getTeamById,
  children,
}: CompareTeamsProps & { children: ReactNode }) => {
  const { duels, forms, opponents } = getComparedMatches(
    tourney,
    [teams[0].id!, teams[1].id!],
    getTeam,
  );
  const squads = getAllSquads(tourney);
  return (
    <>
      {duels.length > 0 && (
        <Card title={t("duels")}>
          <Teams teams={teams} />
          {duels.map(({ match, label }) => (
            <View key={match.id} accessible style={styles.duel}>
              <Text style={styles.duelScore}>{label}</Text>
              <Text style={styles.gray}>
                {[
                  dayjs(match.time).format("dddd LT"),
                  squads.find((s) => s.id == match.squadId)?.name,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </Text>
            </View>
          ))}
        </Card>
      )}
      {forms.some((form) => form.length > 0) && (
        <Card title={t("lastMatches")}>
          {teams.map((team, i) => (
            <View key={team.id} style={styles.line}>
              <TeamName team={team} />
              <Form results={forms[i]} />
            </View>
          ))}
        </Card>
      )}
      {children}
      {opponents.length > 0 && (
        <Card title={t("commonOpponents")}>
          <Teams teams={teams} />
          {opponents.map(({ id, results }) => (
            <View key={id} style={styles.line}>
              <Scores results={results[0]} />
              <Text style={styles.info}>{getTeamById(id)?.name}</Text>
              <Scores results={results[1]} />
            </View>
          ))}
        </Card>
      )}
    </>
  );
};

const Value = ({
  value,
  ratio,
  isBest,
}: {
  value: string | number;
  ratio: string;
  isBest: boolean;
}) => (
  <View style={styles.side}>
    <Text style={[styles.value, isBest && styles.best]}>{value}</Text>
    {!!ratio && <Text style={styles.gray}>{ratio}</Text>}
  </View>
);

const Stats = ({ ranking, teams, period }: CompareTeamsProps) => {
  const rows = getComparedStats(ranking, [teams[0].id!, teams[1].id!], period);
  const leader = getLeader(rows);
  return (
    <Card title={t("stats")}>
      {rows.length == 0 && (
        <Text style={styles.empty}>{t("noMatchPlayed")}</Text>
      )}
      {rows.length > 0 && <Teams teams={teams} />}
      {leader && (
        <Text style={styles.leader}>
          {leader.index === undefined
            ? t("statsEven")
            : t("statsLeader", {
                team: teams[leader.index].name,
                count: leader.count,
                total: leader.total,
              })}
        </Text>
      )}
      {rows.map(({ key, info, values, best, bars }) => (
        <View
          key={key}
          accessible
          accessibilityLabel={`${info} : ${values
            .map(({ value }, i) => `${teams[i].name} ${value}`)
            .join(", ")}`}
          style={styles.stat}
        >
          <View style={styles.values}>
            <Value {...values[0]} isBest={best == 0} />
            <Text style={[styles.info, styles.muted]}>{info}</Text>
            <Value {...values[1]} isBest={best == 1} />
          </View>
          {bars && (
            <View style={styles.bars}>
              {bars.map((bar, i) => (
                <View
                  key={i}
                  style={[
                    styles.bar,
                    { backgroundColor: COLORS[i], flex: bar },
                  ]}
                />
              ))}
            </View>
          )}
        </View>
      ))}
    </Card>
  );
};

// two teams side by side
const CompareTeams = (props: CompareTeamsProps) =>
  // the seasons only have the totals
  props.period == "tourney" ? (
    <Matches {...props}>
      <Stats {...props} />
    </Matches>
  ) : (
    <Stats {...props} />
  );

const styles = StyleSheet.create({
  card: { backgroundColor: "white", borderRadius: 12, padding: 12 },
  title: { fontSize: 18, fontWeight: "bold", marginBottom: 4 },
  teams: { flexDirection: "row", gap: 12, marginBottom: 4 },
  team: { borderBottomWidth: 4, flex: 1, flexDirection: "row", minHeight: 44 },
  line: {
    alignItems: "center",
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: "#9ca3af",
    flexDirection: "row",
    gap: 8,
    minHeight: 48,
    paddingVertical: 6,
  },
  form: { flexDirection: "row", gap: 4 },
  badge: {
    borderRadius: 8,
    fontWeight: "bold",
    minWidth: 28,
    overflow: "hidden",
    paddingVertical: 4,
    textAlign: "center",
  },
  score: { paddingHorizontal: 8 },
  side: { alignItems: "center", flex: 1, gap: 4 },
  info: { flex: 1, textAlign: "center" },
  duel: { alignItems: "center", paddingVertical: 6 },
  duelScore: { fontSize: 24, fontWeight: "bold" },
  gray: { color: "#4b5563", fontSize: 12 },
  leader: { fontWeight: "600", paddingVertical: 6, textAlign: "center" },
  stat: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: "#9ca3af",
    gap: 4,
    paddingVertical: 8,
  },
  values: { alignItems: "center", flexDirection: "row" },
  muted: { color: "#4b5563" },
  value: {
    borderRadius: 8,
    fontSize: 18,
    fontWeight: "bold",
    overflow: "hidden",
    paddingHorizontal: 10,
    paddingVertical: 2,
  },
  best: { backgroundColor: "#bbf7d0" },
  bars: { flexDirection: "row", gap: 2 },
  bar: { borderRadius: 4, height: 8 },
  empty: { color: "#4b5563", paddingVertical: 12, textAlign: "center" },
});

export default CompareTeams;
