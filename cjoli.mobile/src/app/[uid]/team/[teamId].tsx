import dayjs from "dayjs";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { URL } from "../../../api";
import {
  getPeriodAverage,
  getPeriodScore,
  type Period,
} from "../../../compare";
import CompareTeams from "../../../CompareTeams";
import FavoriteButton from "../../../FavoriteButton";
import { getDayFormat, t } from "../../../i18n";
import MainButton from "../../../MainButton";
import { getTeamMatches } from "../../../matches";
import { getPlayerStats } from "../../../matchSheet";
import {
  createGetTeamById,
  getAllSquads,
  getFinalRanks,
  getRecord,
  type TeamInfo,
} from "../../../ranking";
import RankingPage, { type RankingViewProps } from "../../../RankingPage";
import StatsCard from "../../../StatsCard";
import Tabs from "../../../Tabs";
import TeamPlayers from "../../../TeamPlayers";
import TeamPicker from "../../../TeamPicker";
import TeamMatchRow from "../../../TeamMatchRow";
import { useTheme } from "../../../ThemeContext";
import { useRights } from "../../../useScoring";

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
        <StatsCard
          tourney={tourney}
          score={getPeriodScore(ranking, teamId, period)}
          all={getPeriodAverage(ranking, period)}
          hasPoints={period == "tourney"}
        />
      )}
      <MainButton
        label={t("allTourneys")}
        isOutline
        onPress={() => router.push(`/team/${teamId}`)}
      />
    </>
  );
};

const TeamMatches = ({ ranking, getTeam, teamId }: TeamViewProps) => {
  const { card } = useTheme();
  const { tourney } = ranking;
  const squads = getAllSquads(tourney);
  const matches = getTeamMatches(tourney, teamId, getTeam);
  const days = matches.map((m) =>
    dayjs(m.time).format(`dddd ${getDayFormat()}`),
  );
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
  const { isAdmin } = useRights(ranking.tourney);
  const team = createGetTeamById(ranking, myTeamId)(teamId);
  if (!team) {
    return (
      <View style={styles.card}>
        <Text>{t("teamNotFound")}</Text>
      </View>
    );
  }
  const hasPlayers =
    // they can enter them
    isAdmin || getPlayerStats(ranking.tourney, teamId, getTeam).length > 0;
  const tab = selected == "players" && !hasPlayers ? "matches" : selected;
  return (
    <>
      <TeamHeader {...props} team={team} />
      <Tabs
        tabs={[
          { id: "matches", label: t("matches") },
          { id: "stats", label: t("stats") },
          ...(hasPlayers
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
  empty: { color: "#4b5563", paddingVertical: 12, textAlign: "center" },
});

export default TeamScreen;
