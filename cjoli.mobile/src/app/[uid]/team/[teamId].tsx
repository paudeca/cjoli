import dayjs from "dayjs";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { URL } from "../../../api";
import { AverageBar, Strengths } from "../../../Average";
import {
  getPeriodAverage,
  getPeriodScore,
  type Period,
} from "../../../compare";
import CompareTeams from "../../../CompareTeams";
import FavoriteButton from "../../../FavoriteButton";
import { DAY_FORMAT, t } from "../../../i18n";
import MainButton from "../../../MainButton";
import { getTeamMatches } from "../../../matches";
import { getPlayerStats } from "../../../matchSheet";
import {
  COMPACT_STATS,
  createGetTeamById,
  getAllSquads,
  getFinalRanks,
  getRecord,
  getTeamStats,
  type TeamInfo,
} from "../../../ranking";
import RankingPage, { type RankingViewProps } from "../../../RankingPage";
import Tabs from "../../../Tabs";
import TeamPlayers from "../../../TeamPlayers";
import TeamPicker from "../../../TeamPicker";
import TeamMatchRow from "../../../TeamMatchRow";
import { useTheme } from "../../../ThemeContext";

interface TeamViewProps extends RankingViewProps {
  teamId: number;
  // the team to compare with, from a match
  otherId?: number;
}

const TeamStats = (props: TeamViewProps) => {
  const { ranking, getTeam, teamId, myTeamId } = props;
  const [period, setPeriod] = useState<Period>("tourney");
  const [otherId, setOtherId] = useState(props.otherId);
  const { card } = useTheme();
  const { tourney } = ranking;
  const getTeamById = createGetTeamById(ranking, myTeamId);
  const team = getTeamById(teamId);
  const other = getTeamById(otherId);
  const score = getPeriodScore(ranking, teamId, period);
  const stats = score ? getTeamStats(tourney, score) : [];
  const all = getPeriodAverage(ranking, period);
  const averages = all ? getTeamStats(tourney, all) : [];
  // played, wins, draws and losses first
  const tiles = stats.filter((s) => COMPACT_STATS.includes(s.key));
  const rows = stats.filter(
    (s) =>
      !COMPACT_STATS.includes(s.key) &&
      // only known in the tourney
      (s.key != "penalty" || period == "tourney"),
  );
  return (
    <>
      <Tabs
        tabs={[
          { id: "tourney", label: t("thisTourney") },
          { id: "season", label: t("oneSeason") },
          { id: "allTime", label: t("allSeasons") },
        ]}
        selected={period}
        onSelect={setPeriod}
      />
      <View style={[styles.card, styles.compare, card]}>
        <TeamPicker
          ranking={ranking}
          teamId={other?.id}
          text={t("compareWith")}
          hiddenId={teamId}
          onSelect={setOtherId}
        />
        {other && (
          <MainButton
            label={t("stopCompare")}
            isOutline
            onPress={() => setOtherId(undefined)}
          />
        )}
      </View>
      {team && other ? (
        <CompareTeams
          ranking={ranking}
          teams={[team, other]}
          period={period}
          getTeam={getTeam}
          getTeamById={getTeamById}
        />
      ) : (
        <View style={[styles.card, card]}>
          {!score?.game ? (
            <Text style={styles.empty}>{t("noMatchPlayed")}</Text>
          ) : (
            <>
              <Strengths score={score} all={all} />
              <View style={styles.tiles}>
                {tiles.map(({ key, info, value, ratio }) => (
                  <View key={key} accessible style={styles.tile}>
                    <Text style={styles.tileValue}>{value}</Text>
                    <Text style={styles.tileInfo}>{info}</Text>
                    {!!ratio && <Text style={styles.ratio}>{ratio}</Text>}
                  </View>
                ))}
              </View>
              {period == "tourney" && (
                <View accessible style={styles.stat}>
                  <Text style={{ flex: 1 }}>{t("points")}</Text>
                  <Text style={styles.value}>{score.total}</Text>
                </View>
              )}
              {rows.map(({ key, info, value, ratio, rank }) => (
                <View key={key} accessible style={styles.stat}>
                  <View style={{ flex: 1 }}>
                    <Text>{info}</Text>
                    <AverageBar statKey={key} score={score} all={all} />
                    {!!ratio && (
                      <Text style={styles.ratio}>
                        {ratio}
                        {!!all?.game &&
                          key != "goalDiff" &&
                          ` · ${t("average")} : ${averages.find((a) => a.key == key)?.ratio}`}
                      </Text>
                    )}
                  </View>
                  <Text style={styles.rank}>{rank}</Text>
                  <Text style={styles.value}>{value}</Text>
                </View>
              ))}
            </>
          )}
        </View>
      )}
    </>
  );
};

const TeamMatches = ({ ranking, getTeam, teamId }: TeamViewProps) => {
  const { card } = useTheme();
  const { tourney } = ranking;
  const squads = getAllSquads(tourney);
  const matches = getTeamMatches(tourney, teamId, getTeam);
  const days = matches.map((m) => dayjs(m.time).format(`dddd ${DAY_FORMAT}`));
  return (
    <View style={[styles.card, card]}>
      {matches.length == 0 && <Text style={styles.empty}>{t("noMatch")}</Text>}
      {matches.map((match, i) => (
        <View key={`${match.isEvent}-${match.id}`}>
          {days[i] != days[i - 1] && (
            <Text accessibilityRole="header" style={styles.day}>
              {days[i]}
            </Text>
          )}
          <TeamMatchRow
            match={match}
            teamId={teamId}
            squadName={squads.find((s) => s.id == match.squadId)?.name}
            getTeam={getTeam}
          />
        </View>
      ))}
    </View>
  );
};

const TeamHeader = ({
  ranking,
  getTeam,
  saveMyTeam,
  teamId,
  team,
}: TeamViewProps & { team: TeamInfo }) => {
  const { tourney, scores } = ranking;
  const place = getFinalRanks(ranking).find(
    ({ positionId }) => positionId && getTeam(positionId).id == teamId,
  )?.order;
  const score = scores.scoreTeams[teamId];
  const [logo] = team.logos;
  return (
    <View style={[styles.card, styles.header, useTheme().card]}>
      {!!logo && (
        <Image
          source={{ uri: logo.startsWith("/") ? URL + logo : logo }}
          style={styles.logo}
          resizeMode="contain"
        />
      )}
      <View style={{ flex: 1, gap: 2 }}>
        <Text accessibilityRole="header" style={styles.name}>
          {team.name}
        </Text>
        {!!place && (
          <Text style={{ fontWeight: "600" }}>
            {t("placeOf", { count: place, total: tourney.ranks.length })}
          </Text>
        )}
        {!!score?.game && (
          <Text style={styles.details}>{getRecord(score)}</Text>
        )}
      </View>
      <FavoriteButton team={team} saveMyTeam={saveMyTeam} />
    </View>
  );
};

const TeamView = (props: TeamViewProps) => {
  const { ranking, getTeam, myTeamId, teamId } = props;
  const [selected, setSelected] = useState<"matches" | "stats" | "players">(
    props.otherId ? "stats" : "matches",
  );
  const team = createGetTeamById(ranking, myTeamId)(teamId);
  if (!team) {
    return (
      <View style={styles.card}>
        <Text>{t("teamNotFound")}</Text>
      </View>
    );
  }
  const players = getPlayerStats(ranking.tourney, teamId, getTeam);
  const tab =
    selected == "players" && players.length == 0 ? "matches" : selected;
  return (
    <>
      <TeamHeader {...props} team={team} />
      <Tabs
        tabs={[
          { id: "matches", label: t("matches") },
          { id: "stats", label: t("stats") },
          ...(players.length > 0
            ? [{ id: "players" as const, label: t("players") }]
            : []),
        ]}
        selected={tab}
        onSelect={setSelected}
      />
      {tab == "matches" && <TeamMatches {...props} />}
      {tab == "stats" && <TeamStats {...props} />}
      {tab == "players" && (
        <TeamPlayers ranking={ranking} getTeam={getTeam} teamId={teamId} />
      )}
    </>
  );
};

const TeamScreen = () => {
  const { uid, teamId, other } = useLocalSearchParams<{
    uid: string;
    teamId: string;
    other?: string;
  }>();
  return (
    <RankingPage uid={uid} title={t("teamPage")}>
      {(props) => (
        <TeamView
          {...props}
          teamId={Number(teamId)}
          otherId={other ? Number(other) : undefined}
        />
      )}
    </RankingPage>
  );
};

const styles = StyleSheet.create({
  card: { backgroundColor: "white", borderRadius: 12, padding: 12 },
  compare: { gap: 8 },
  header: { flexDirection: "row", alignItems: "center", gap: 12 },
  logo: { height: 72, width: 72 },
  name: { fontSize: 20, fontWeight: "bold" },
  details: { color: "#4b5563" },
  day: { fontWeight: "bold", paddingVertical: 8 },
  tiles: { flexDirection: "row", gap: 6, marginBottom: 8 },
  tile: {
    alignItems: "center",
    backgroundColor: "#f3f4f6",
    borderRadius: 8,
    flex: 1,
    paddingHorizontal: 2,
    paddingVertical: 8,
  },
  tileValue: { fontSize: 24, fontWeight: "bold" },
  tileInfo: { color: "#4b5563", fontSize: 12, textAlign: "center" },
  empty: { color: "#4b5563", paddingVertical: 12, textAlign: "center" },
  stat: {
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: "#9ca3af",
    gap: 8,
    minHeight: 44,
    paddingVertical: 4,
  },
  ratio: { color: "#4b5563", fontSize: 12 },
  rank: { color: "#4b5563" },
  value: { fontSize: 18, fontWeight: "bold", minWidth: 44, textAlign: "right" },
});

export default TeamScreen;
