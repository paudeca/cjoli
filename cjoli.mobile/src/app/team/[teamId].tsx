import { useQueries, useQuery } from "@tanstack/react-query";
import dayjs from "dayjs";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Image, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  teamScoresQuery,
  teamTourneysQuery,
  tourneyResultQuery,
  URL,
} from "../../api";
import { t } from "../../i18n";
import QueryStatus from "../../QueryStatus";
import { RESULT_COLORS } from "../../ScoreBadge";
import { getTeamSeasons } from "../../seasons";
import StaleNotice from "../../StaleNotice";
import StatsCard from "../../StatsCard";
import Tabs from "../../Tabs";
import TourneyLine from "../../TourneyLine";
import { useTheme } from "../../ThemeContext";
import { useRefresh } from "../../useRefresh";

type Season = ReturnType<typeof getTeamSeasons>[number];

const Result = ({ isComing, isPast, result }: Season["tourneys"][number]) => {
  const place = isPast && result?.place;
  return (
    <Text style={styles.place}>
      {isComing && t("coming")}
      {!isComing && !isPast && t("live")}
      {!!place &&
        `${["🥇 ", "🥈 ", "🥉 "][place - 1] ?? ""}${t("placeOf", { count: place, total: result.total })}`}
    </Text>
  );
};

const SeasonBySeason = ({ seasons }: { seasons: Season[] }) => {
  const known = seasons.filter((s) => s.winShare !== undefined).reverse();
  const { card } = useTheme();
  // nothing to compare
  if (known.length < 2) return null;
  return (
    <View style={[styles.card, card]}>
      <Text accessibilityRole="header" style={styles.title}>
        {t("seasonBySeason")}
      </Text>
      <Text style={styles.gray}>{t("winShare")}</Text>
      {known.map(({ season, game, winShare = 0 }) => (
        <View key={season} accessible style={styles.season}>
          <View style={styles.row}>
            <Text>{season}</Text>
            <Text style={styles.gray}>
              {`${Math.round(winShare * 100)} % · ${t("playedMatches", { count: game })}`}
            </Text>
          </View>
          <View style={styles.bar}>
            <View style={[styles.value, { width: `${winShare * 100}%` }]} />
          </View>
        </View>
      ))}
    </View>
  );
};

const Tourneys = ({ seasons }: { seasons: Season[] }) => (
  <View style={[styles.card, useTheme().card]}>
    <Text accessibilityRole="header" style={styles.title}>
      {t("teamTourneys")}
    </Text>
    {seasons.map(({ season, tourneys }) => (
      <View key={season}>
        <Text style={styles.year}>{season}</Text>
        {tourneys.map((row) => (
          <TourneyLine key={row.tourney.uid} tourney={row.tourney}>
            <Result {...row} />
          </TourneyLine>
        ))}
      </View>
    ))}
  </View>
);

// empty: all of them
const Filter = ({
  values = [],
  all,
  selected,
  onSelect,
}: {
  values?: string[];
  all: string;
  selected: string;
  onSelect: (value: string) => void;
}) =>
  values.length > 1 && (
    <Tabs
      tabs={[
        { id: "", label: all },
        ...values.map((value) => ({ id: value, label: value })),
      ]}
      selected={selected}
      onSelect={onSelect}
    />
  );

// a team out of a tourney
const TeamScreen = () => {
  const teamId = Number(useLocalSearchParams<{ teamId: string }>().teamId);
  const insets = useSafeAreaInsets();
  const [season, setSeason] = useState("");
  const [category, setCategory] = useState("");
  const all = useQuery(teamScoresQuery(teamId));
  const scores = useQuery(teamScoresQuery(teamId, season, category));
  const tourneysOfTeam = useQuery(teamTourneysQuery(teamId));
  const tourneys = (tourneysOfTeam.data ?? []).filter(
    (tourney) =>
      (!season || tourney.season == season) &&
      (!category || tourney.category == category),
  );
  const results = useQueries({
    queries: tourneys.map(({ uid, startTime }) => ({
      ...tourneyResultQuery(uid, teamId),
      enabled: dayjs().isAfter(startTime),
    })),
  });
  const refetch = () =>
    Promise.all([
      all.refetch(),
      scores.refetch(),
      tourneysOfTeam.refetch(),
      ...results.filter((r) => r.isEnabled).map((r) => r.refetch()),
    ]);
  const refreshControl = useRefresh(refetch);
  const { card } = useTheme();
  const seasons = getTeamSeasons(
    tourneys,
    results.map((r) => r.data),
  );

  if (!all.data?.team) {
    return <QueryStatus isPending={all.isPending} onRetry={all.refetch} />;
  }
  const { team } = all.data;
  return (
    <>
      <StaleNotice {...all} />
      <ScrollView
        refreshControl={refreshControl}
        contentContainerStyle={{
          gap: 16,
          padding: 16,
          paddingBottom: insets.bottom + 16,
        }}
      >
        <View style={[styles.card, styles.header, card]}>
          {!!team.logo && (
            <Image
              source={{
                uri: team.logo.startsWith("/") ? URL + team.logo : team.logo,
              }}
              style={styles.logo}
              resizeMode="contain"
            />
          )}
          <Text accessibilityRole="header" style={styles.name}>
            {team.name}
          </Text>
        </View>
        <Filter
          values={[...(all.data.seasons ?? [])].reverse()}
          all={t("allSeasons")}
          selected={season}
          onSelect={setSeason}
        />
        <Filter
          values={all.data.categories}
          all={t("allCategories")}
          selected={category}
          onSelect={setCategory}
        />
        {scores.data ? (
          <StatsCard
            score={scores.data.scores.scoreTeamsAllTime?.[teamId]}
            all={scores.data.scores.scoreAllTime}
          />
        ) : (
          <QueryStatus isPending={scores.isPending} onRetry={scores.refetch} />
        )}
        {seasons.length > 0 && <Tourneys seasons={seasons} />}
        <SeasonBySeason seasons={seasons} />
      </ScrollView>
    </>
  );
};

const styles = StyleSheet.create({
  card: { backgroundColor: "white", borderRadius: 12, padding: 12 },
  header: { alignItems: "center", flexDirection: "row", gap: 12 },
  logo: { height: 72, width: 72 },
  name: { flexShrink: 1, fontSize: 20, fontWeight: "bold" },
  title: { fontSize: 18, fontWeight: "bold" },
  year: { color: "#4b5563", marginTop: 12 },
  place: { fontWeight: "600", marginLeft: "auto" },
  gray: { color: "#4b5563", fontSize: 12 },
  season: { marginTop: 12 },
  row: { flexDirection: "row", justifyContent: "space-between" },
  bar: {
    backgroundColor: "#e5e7eb",
    borderRadius: 4,
    height: 8,
    marginTop: 6,
  },
  value: { ...RESULT_COLORS.win, borderRadius: 4, height: 8 },
});

export default TeamScreen;
