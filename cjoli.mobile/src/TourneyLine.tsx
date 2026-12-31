import { router } from "expo-router";
import type { ReactNode } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import type { Tourney } from "../../cjoli.client/src/models";
import { formatDates, getShortName } from "./tourneys";
import { useTourneyLogo } from "./useTourneyLogo";

export const openTourney = ({ uid }: Tourney) =>
  router.push({ pathname: "/[uid]", params: { uid } });

// the logo of the club which hosts it, or its initial
export const TourneyLogo = ({
  tourney,
  size,
}: {
  tourney: Tourney;
  size: number;
}) => {
  const logo = useTourneyLogo(tourney);
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.logo,
        { borderRadius: size / 2, height: size, width: size },
      ]}
    >
      {logo ? (
        <Image
          source={{ uri: logo }}
          style={styles.logoImage}
          resizeMode="contain"
        />
      ) : (
        <Text
          allowFontScaling={false}
          style={[styles.initial, { fontSize: size * 0.4 }]}
        >
          {tourney.name[0]}
        </Text>
      )}
    </View>
  );
};

// a past tourney, on one line
const TourneyLine = ({
  tourney,
  children,
}: {
  tourney: Tourney;
  // instead of its dates
  children?: ReactNode;
}) => (
  <Pressable
    accessibilityRole="button"
    style={styles.line}
    onPress={() => openTourney(tourney)}
  >
    <TourneyLogo tourney={tourney} size={36} />
    <Text style={styles.name}>{getShortName(tourney)}</Text>
    {!!tourney.category && (
      <Text style={styles.category}>{tourney.category}</Text>
    )}
    {children ?? <Text style={styles.dates}>{formatDates(tourney, true)}</Text>}
  </Pressable>
);

const styles = StyleSheet.create({
  logo: {
    alignItems: "center",
    backgroundColor: "white",
    borderColor: "#d1d5db",
    borderWidth: StyleSheet.hairlineWidth,
    justifyContent: "center",
  },
  logoImage: { height: "75%", width: "75%" },
  initial: { color: "#4b5563", fontWeight: "bold" },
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
});

export default TourneyLine;
