import {
  focusManager,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import dayjs from "dayjs";
import "dayjs/locale/fr";
import localizedFormat from "dayjs/plugin/localizedFormat";
import relativeTime from "dayjs/plugin/relativeTime";
import { router, Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import {
  AppState,
  Image,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type ColorValue,
} from "react-native";
import { listenTaps } from "../push";
import { followMyTeams } from "../useMyTeam";

dayjs.extend(localizedFormat);
dayjs.extend(relativeTime);
// shortcut: French only, use the web translations when another language is needed
dayjs.locale("fr");

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1 } },
});

// update when the app comes back to the front, pause when it leaves it
AppState.addEventListener("change", (state) =>
  focusManager.setFocused(state == "active"),
);

followMyTeams();

// a tourney opened from a link still goes back to the list
export const unstable_settings = { anchor: "index" };

// opened from a link or a notification, they go back to their tourney
const TOURNEY_PAGES = [
  "[uid]/match/[matchId]",
  "[uid]/team/[teamId]",
  "[uid]/gallery",
  "[uid]/forecast",
];

const HomeTitle = () => (
  <View style={{ alignItems: "center", flexDirection: "row", gap: 10 }}>
    <Image
      source={require("../../assets/icon.png")}
      style={{ borderRadius: 8, height: 36, width: 36 }}
    />
    <Text
      accessibilityRole="header"
      style={{ color: "white", fontSize: 20, fontWeight: "bold" }}
    >
      CJoli
    </Text>
  </View>
);

// recalls the app on each page, next to its title
const PageTitle = ({
  children,
  tintColor,
}: {
  children: string;
  tintColor?: ColorValue;
}) => (
  <View
    style={[
      styles.page,
      // the header does not cut it: the back arrow before, « Partager » after
      { maxWidth: useWindowDimensions().width - 180 },
    ]}
  >
    <Image source={require("../../assets/icon.png")} style={styles.logo} />
    <Text
      accessibilityRole="header"
      numberOfLines={1}
      style={[styles.title, { color: tintColor }]}
    >
      {children}
    </Text>
  </View>
);

const RootLayout = () => {
  // once the navigation is ready. navigate: a page already open is not opened twice
  useEffect(() => {
    listenTaps((path) => router.navigate(`/${path}`));
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      {/* before the screens: the last one wins */}
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: "#202644" },
          headerTintColor: "white",
          headerTitle: PageTitle,
          contentStyle: { backgroundColor: "#202644" },
        }}
      >
        <Stack.Screen
          name="index"
          options={{ title: "CJoli", headerTitle: HomeTitle }}
        />
        <Stack.Screen name="[uid]" options={{ title: "" }} />
        {TOURNEY_PAGES.map((name) => (
          <Stack.Screen
            key={name}
            name={name}
            options={{ title: "" }}
            unstable_requiredScreensBelow={["[uid]"]}
          />
        ))}
      </Stack>
    </QueryClientProvider>
  );
};

const styles = StyleSheet.create({
  page: { alignItems: "center", flexDirection: "row", flexShrink: 1, gap: 8 },
  logo: { borderRadius: 6, height: 28, width: 28 },
  title: { flexShrink: 1, fontSize: 18, fontWeight: "600" },
});

export default RootLayout;
