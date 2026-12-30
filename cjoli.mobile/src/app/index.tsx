import { useQueries, useQuery } from "@tanstack/react-query";
import dayjs from "dayjs";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, SectionList, StyleSheet, Text } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Tourney } from "../../../cjoli.client/src/models";
import { teamTourneysQuery, tourneysQuery } from "../api";
import QueryStatus from "../QueryStatus";
import StaleNotice from "../StaleNotice";
import Tabs from "../Tabs";
import { useTheme } from "../ThemeContext";
import {
  formatDates,
  getCategories,
  getShortName,
  groupTourneys,
} from "../tourneys";
import UpdateNotice from "../UpdateNotice";
import { useMyTeamIds } from "../useMyTeam";
import { useRefresh } from "../useRefresh";

// not the name of a category
const MY_TEAM = "my-team";

const openTourney = ({ uid }: Tourney) =>
  router.push({ pathname: "/[uid]", params: { uid } });

// a tourney which is live or to come
const TourneyCard = ({
  tourney,
  isLive,
}: {
  tourney: Tourney;
  isLive: boolean;
}) => {
  const { secondary, onSecondary } = useTheme();
  const color = { color: onSecondary };
  const fromNow = dayjs(tourney.startTime).fromNow();
  return (
    <Pressable
      accessibilityRole="button"
      style={[styles.card, { backgroundColor: secondary }]}
      onPress={() => openTourney(tourney)}
    >
      <Text style={[styles.when, color]}>
        {isLive ? "● En direct" : fromNow[0].toUpperCase() + fromNow.slice(1)}
      </Text>
      <Text style={[styles.bigName, color]}>{getShortName(tourney)}</Text>
      <Text style={color}>
        {[tourney.category, formatDates(tourney)].filter(Boolean).join(" · ")}
      </Text>
    </Pressable>
  );
};

// a past tourney, on one line
const TourneyLine = ({ tourney }: { tourney: Tourney }) => (
  <Pressable
    accessibilityRole="button"
    style={styles.line}
    onPress={() => openTourney(tourney)}
  >
    <Text style={styles.name}>{getShortName(tourney)}</Text>
    {!!tourney.category && (
      <Text style={styles.category}>{tourney.category}</Text>
    )}
    <Text style={styles.dates}>{formatDates(tourney, true)}</Text>
  </Pressable>
);

const TourneyList = () => {
  const [selected, setSelected] = useState("");
  const insets = useSafeAreaInsets();
  const { data, isPending, isError, isFetching, dataUpdatedAt, refetch } =
    useQuery(tourneysQuery);
  const myTeamIds = useMyTeamIds();
  const teamQueries = useQueries({
    queries: myTeamIds.map(teamTourneysQuery),
  });
  const refetchTeams = () => Promise.all(teamQueries.map((q) => q.refetch()));
  const refreshControl = useRefresh(() =>
    Promise.all([refetch(), refetchTeams()]),
  );

  if (!data) {
    return <QueryStatus isPending={isPending} onRetry={refetch} />;
  }

  const categories = getCategories(data);
  const tabs = [
    { id: "", label: "Tous" },
    ...categories.map((c) => ({ id: c, label: c })),
    ...(myTeamIds.length > 0 ? [{ id: MY_TEAM, label: "Mon équipe" }] : []),
  ];
  // all, also when the filter is no longer in the list
  const filter = tabs.some((tab) => tab.id == selected) ? selected : "";
  const teamUids = teamQueries.flatMap((q) => q.data ?? []).map((t) => t.uid);
  const isTeamMissing =
    filter == MY_TEAM && !teamQueries.some((query) => query.data);

  return (
    <>
      <UpdateNotice />
      <StaleNotice {...{ isError, isFetching, dataUpdatedAt }} />
      <SectionList
        refreshControl={refreshControl}
        sections={groupTourneys(
          data.filter((t) =>
            filter == MY_TEAM
              ? teamUids.includes(t.uid)
              : !filter || t.category == filter,
          ),
        )}
        keyExtractor={(tourney) => tourney.uid}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 8,
          paddingBottom: insets.bottom + 16,
        }}
        ListHeaderComponent={
          tabs.length > 2 ? (
            <Tabs tabs={tabs} selected={filter} onSelect={setSelected} />
          ) : undefined
        }
        renderSectionHeader={({ section }) =>
          section.title ? (
            <Text accessibilityRole="header" style={styles.title}>
              {section.title}
            </Text>
          ) : null
        }
        renderItem={({ item, section }) =>
          section.type == "past" ? (
            <TourneyLine tourney={item} />
          ) : (
            <TourneyCard tourney={item} isLive={section.type == "live"} />
          )
        }
        ListFooterComponent={
          <Pressable
            accessibilityRole="button"
            style={styles.admin}
            onPress={() => router.push("/login")}
          >
            <Text style={styles.adminText}>Espace organisateur</Text>
          </Pressable>
        }
        ListEmptyComponent={
          isTeamMissing ? (
            <QueryStatus
              isPending={teamQueries.some((query) => query.isPending)}
              onRetry={refetchTeams}
            />
          ) : (
            <Text style={styles.message}>Aucun tournoi.</Text>
          )
        }
      />
    </>
  );
};

const styles = StyleSheet.create({
  title: {
    color: "white",
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 8,
    marginTop: 20,
  },
  card: { borderRadius: 12, gap: 4, marginTop: 12, padding: 16 },
  when: { fontWeight: "600" },
  bigName: { fontSize: 24, fontWeight: "bold" },
  line: {
    alignItems: "center",
    backgroundColor: "white",
    borderColor: "#9ca3af",
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  name: { flexShrink: 1, fontSize: 16, fontWeight: "600" },
  category: {
    backgroundColor: "#e5e7eb",
    borderRadius: 10,
    fontSize: 12,
    overflow: "hidden",
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  dates: { color: "#4b5563", marginLeft: "auto" },
  admin: {
    alignSelf: "center",
    justifyContent: "center",
    marginTop: 16,
    minHeight: 48,
  },
  adminText: { color: "white", textDecorationLine: "underline" },
  message: { color: "white", fontSize: 16, marginTop: 24, textAlign: "center" },
});

export default TourneyList;
