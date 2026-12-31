import { useQuery } from "@tanstack/react-query";
import dayjs from "dayjs";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, SectionList, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Tourney } from "../../../cjoli.client/src/models";
import { teamsQuery, tourneysQuery } from "../api";
import { t } from "../i18n";
import LanguageButton from "../LanguageButton";
import QueryStatus from "../QueryStatus";
import StaleNotice from "../StaleNotice";
import Tabs from "../Tabs";
import TeamName from "../TeamName";
import { useTheme } from "../ThemeContext";
import {
  formatDates,
  getCategories,
  getShortName,
  groupTourneys,
} from "../tourneys";
import TourneyLine, { openTourney, TourneyLogo } from "../TourneyLine";
import UpdateNotice from "../UpdateNotice";
import { useMyTeamIds } from "../useMyTeam";
import { useRefresh } from "../useRefresh";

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
      <TourneyLogo tourney={tourney} size={56} />
      <View style={styles.cardText}>
        <Text style={[styles.when, color]}>
          {isLive
            ? `● ${t("live")}`
            : fromNow[0].toUpperCase() + fromNow.slice(1)}
        </Text>
        <Text style={[styles.bigName, color]}>{getShortName(tourney)}</Text>
        <Text style={color}>
          {[tourney.category, formatDates(tourney)].filter(Boolean).join(" · ")}
        </Text>
      </View>
    </Pressable>
  );
};

// the teams with a star, to open their page out of a tourney
const MyTeams = () => {
  const myTeamIds = useMyTeamIds();
  const { data = [] } = useQuery(teamsQuery);
  const teams = data.filter(({ id }) => myTeamIds.includes(id));
  if (teams.length == 0) return null;
  return (
    <View style={styles.myTeams}>
      {teams.map(({ id, name, logo }) => (
        <Pressable
          key={id}
          accessibilityRole="button"
          accessibilityLabel={t("teamPageOf", { team: name })}
          style={styles.myTeam}
          onPress={() => router.push(`/team/${id}`)}
        >
          <TeamName
            team={{ id, name, logos: logo ? [logo] : [], isMine: true }}
          />
          <Text>›</Text>
        </Pressable>
      ))}
    </View>
  );
};

const TourneyList = () => {
  const [selected, setSelected] = useState("");
  const insets = useSafeAreaInsets();
  const { data, isPending, isError, isFetching, dataUpdatedAt, refetch } =
    useQuery(tourneysQuery);
  const { refetch: refetchLogos } = useQuery(teamsQuery);
  const refreshControl = useRefresh(() =>
    Promise.all([refetch(), refetchLogos()]),
  );

  if (!data) {
    return <QueryStatus isPending={isPending} onRetry={refetch} />;
  }

  const categories = getCategories(data);
  const tabs = [
    { id: "", label: t("all") },
    ...categories.map((c) => ({ id: c, label: c })),
  ];
  // all, also when the filter is no longer in the list
  const filter = tabs.some((tab) => tab.id == selected) ? selected : "";

  return (
    <>
      <UpdateNotice />
      <StaleNotice {...{ isError, isFetching, dataUpdatedAt }} />
      <SectionList
        refreshControl={refreshControl}
        sections={groupTourneys(
          data.filter((t) => !filter || t.category == filter),
        )}
        keyExtractor={(tourney) => tourney.uid}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 8,
          paddingBottom: insets.bottom + 16,
        }}
        ListHeaderComponent={
          <>
            <MyTeams />
            {tabs.length > 2 && (
              <Tabs tabs={tabs} selected={filter} onSelect={setSelected} />
            )}
          </>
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
            <Text style={styles.adminText}>{t("organizer")}</Text>
          </Pressable>
        }
        ListEmptyComponent={
          <Text style={styles.message}>{t("noTourney")}</Text>
        }
      />
    </>
  );
};

const HomeScreen = () => (
  <>
    <LanguageButton />
    <TourneyList />
  </>
);

const styles = StyleSheet.create({
  myTeams: { gap: 8, marginBottom: 12 },
  myTeam: {
    alignItems: "center",
    backgroundColor: "white",
    borderRadius: 12,
    flexDirection: "row",
    minHeight: 48,
    paddingHorizontal: 12,
  },
  title: {
    color: "white",
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 8,
    marginTop: 20,
  },
  card: {
    alignItems: "center",
    borderRadius: 12,
    flexDirection: "row",
    gap: 12,
    marginTop: 12,
    padding: 16,
  },
  cardText: { flex: 1, gap: 4 },
  when: { fontWeight: "600" },
  bigName: { fontSize: 24, fontWeight: "bold" },
  admin: {
    alignSelf: "center",
    justifyContent: "center",
    marginTop: 16,
    minHeight: 48,
  },
  adminText: { color: "white", textDecorationLine: "underline" },
  message: { color: "white", fontSize: 16, marginTop: 24, textAlign: "center" },
});

export default HomeScreen;
