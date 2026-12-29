import { useQuery } from "@tanstack/react-query";
import dayjs from "dayjs";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, SectionList, StyleSheet, Text } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Tourney } from "../../../cjoli.client/src/models";
import { tourneysQuery } from "../api";
import QueryStatus from "../QueryStatus";
import StaleNotice from "../StaleNotice";
import Tabs from "../Tabs";
import { getCategories, groupTourneys } from "../tourneys";
import UpdateNotice from "../UpdateNotice";
import { useRefresh } from "../useRefresh";

const TourneyCard = ({
  tourney,
  isLive,
}: {
  tourney: Tourney;
  isLive: boolean;
}) => (
  <Pressable
    accessibilityRole="button"
    style={styles.card}
    onPress={() =>
      router.push({ pathname: "/[uid]", params: { uid: tourney.uid } })
    }
  >
    <Text style={styles.name}>{tourney.name}</Text>
    <Text style={styles.detail}>
      {[tourney.category, tourney.season].filter(Boolean).join(" · ")}
    </Text>
    <Text style={styles.dates}>
      {dayjs(tourney.startTime).format("ddd LL")} -{" "}
      {dayjs(tourney.endTime).format("ddd LL")}
    </Text>
    {!isLive && (
      <Text style={[styles.detail, styles.fromNow]}>
        {dayjs(tourney.startTime).fromNow()}
      </Text>
    )}
  </Pressable>
);

const TourneyList = () => {
  const [selected, setSelected] = useState("");
  const insets = useSafeAreaInsets();
  const { data, isPending, isError, isFetching, dataUpdatedAt, refetch } =
    useQuery(tourneysQuery);
  const refreshControl = useRefresh(refetch);

  if (!data) {
    return <QueryStatus isPending={isPending} onRetry={refetch} />;
  }

  const categories = getCategories(data);
  // all, also when the category is no longer in the list
  const category = categories.includes(selected) ? selected : "";

  return (
    <>
      <UpdateNotice />
      <StaleNotice {...{ isError, isFetching, dataUpdatedAt }} />
      <SectionList
        refreshControl={refreshControl}
        sections={groupTourneys(
          data.filter((t) => !category || t.category == category),
        )}
        keyExtractor={(tourney) => tourney.uid}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={{
          gap: 12,
          paddingHorizontal: 16,
          paddingTop: 8,
          paddingBottom: insets.bottom + 16,
        }}
        ListHeaderComponent={
          categories.length > 1 ? (
            <Tabs
              tabs={[
                { id: "", label: "Tous" },
                ...categories.map((c) => ({ id: c, label: c })),
              ]}
              selected={category}
              onSelect={setSelected}
            />
          ) : undefined
        }
        renderSectionHeader={({ section }) => (
          <Text accessibilityRole="header" style={styles.title}>
            {section.title}
          </Text>
        )}
        renderItem={({ item, section }) => (
          <TourneyCard tourney={item} isLive={section.type == "live"} />
        )}
        ListEmptyComponent={<Text style={styles.message}>Aucun tournoi.</Text>}
      />
    </>
  );
};

const styles = StyleSheet.create({
  title: { color: "white", fontSize: 22, fontWeight: "bold", marginTop: 8 },
  card: { backgroundColor: "white", borderRadius: 12, padding: 12, gap: 4 },
  name: { fontSize: 18, fontWeight: "600" },
  detail: { color: "#4b5563" },
  dates: { fontWeight: "500" },
  fromNow: { alignSelf: "flex-end" },
  message: { color: "white", fontSize: 16, textAlign: "center" },
});

export default TourneyList;
