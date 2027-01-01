import { useQuery } from "@tanstack/react-query";
import { useGlobalSearchParams, useRouter, useSegments } from "expo-router";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import {
  SafeAreaInsetsContext,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import type { Ranking } from "../../cjoli.client/src/models";
import { rankingQuery } from "./api";
import { hasForecasts } from "./forecasts";
import { t } from "./i18n";
import Star from "./Star";
import { useMyTeam } from "./useMyTeam";
import { useTourneyTheme } from "./useTourneyTheme";

interface MenuBarProps {
  ranking: Ranking;
  // after the tourney in the address
  page: string;
}

const MenuBar = ({ ranking, page }: MenuBarProps) => {
  const { tourney } = ranking;
  const { myTeamId } = useMyTeam(tourney);
  const { primary, onPrimary } = useTourneyTheme(tourney, myTeamId);
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const items = [
    { id: "", label: t("tourney"), icon: "🏆" },
    { id: myTeamId ? `team/${myTeamId}` : "team", label: t("myTeam") },
    { id: "gallery", label: t("photos"), icon: "📷" },
    ...(hasForecasts(ranking)
      ? [{ id: "forecast", label: t("forecasts"), icon: "🎯" }]
      : []),
  ];
  const open = (id: string) => {
    const path = `/${encodeURIComponent(tourney.uid)}` as const;
    // always just above the tourney: the back button returns to it
    if (page) router.dismissTo(path);
    if (id) router.push(`${path}/${id}` as typeof path);
  };
  return (
    <View
      accessibilityRole="tablist"
      style={[styles.bar, { paddingBottom: insets.bottom }]}
    >
      {items.map(({ id, label, icon }) => {
        const isActive = id == page;
        return (
          <Pressable
            key={label}
            accessibilityRole="tab"
            accessibilityLabel={label}
            accessibilityState={{ selected: isActive }}
            style={styles.item}
            onPress={() => !isActive && open(id)}
          >
            <View
              // drawn again: Android loses the corners of a color added later
              key={String(isActive)}
              style={[styles.pill, isActive && { backgroundColor: primary }]}
            >
              {icon ? (
                <Text style={styles.icon}>{icon}</Text>
              ) : (
                <Star size={20} color={isActive ? onPrimary : undefined} />
              )}
            </View>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={[styles.label, isActive && styles.active]}
            >
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
};

// the pages, with the same menu as the website at the bottom of those of a tourney
const TourneyMenu = ({ children }: { children: ReactNode }) => {
  const { uid = "", teamId } = useGlobalSearchParams<{
    uid?: string;
    teamId?: string;
  }>();
  const [root, ...segments] = useSegments() as string[];
  const page = segments.join("/").replace("[teamId]", teamId ?? "");
  const insets = useSafeAreaInsets();
  const { data: ranking } = useQuery({
    ...rankingQuery(uid),
    enabled: !!uid,
    // the page updates it
    staleTime: Infinity,
  });
  // the keyboard takes the place in the chat
  // back on the home page, the address keeps the uid
  const isVisible = root == "[uid]" && !!ranking && page != "chat";
  return (
    <>
      <SafeAreaInsetsContext.Provider
        // the menu is already above the buttons of the phone
        value={isVisible ? { ...insets, bottom: 0 } : insets}
      >
        <View style={styles.pages}>{children}</View>
      </SafeAreaInsetsContext.Provider>
      {isVisible && <MenuBar ranking={ranking} page={page} />}
    </>
  );
};

const styles = StyleSheet.create({
  pages: { flex: 1 },
  bar: {
    backgroundColor: "white",
    borderColor: "#d1d5db",
    borderTopWidth: 1,
    flexDirection: "row",
  },
  item: {
    alignItems: "center",
    flex: 1,
    gap: 2,
    justifyContent: "center",
    minHeight: 56,
    paddingHorizontal: 2,
    paddingVertical: 4,
  },
  pill: {
    alignItems: "center",
    borderRadius: 14,
    height: 28,
    justifyContent: "center",
    width: 56,
  },
  icon: { fontSize: 18 },
  label: { color: "#4b5563", fontSize: 12 },
  active: { color: "black", fontWeight: "bold" },
});

export default TourneyMenu;
