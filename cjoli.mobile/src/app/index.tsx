import { useQuery } from "@tanstack/react-query";
import dayjs from "dayjs";
import { router } from "expo-router";
import { Pressable, SectionList, StyleSheet, Text } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Tourney } from "../../../cjoli.client/src/models";
import { getTourneys } from "../api";
import QueryStatus from "../QueryStatus";
import StaleNotice from "../StaleNotice";
import { groupTourneys } from "../tourneys";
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
  const insets = useSafeAreaInsets();
  const { data, isPending, isError, dataUpdatedAt, refetch } = useQuery({
    queryKey: ["tourneys"],
    queryFn: getTourneys,
  });
  const refreshControl = useRefresh(refetch);

  if (!data) {
    return <QueryStatus isPending={isPending} onRetry={refetch} />;
  }

  return (
    <>
      {isError && <StaleNotice updatedAt={dataUpdatedAt} />}
      <SectionList
        refreshControl={refreshControl}
        sections={groupTourneys(data)}
        keyExtractor={(tourney) => tourney.uid}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={{
          gap: 12,
          paddingHorizontal: 16,
          paddingTop: 8,
          paddingBottom: insets.bottom + 16,
        }}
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
