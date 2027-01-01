import {
  focusManager,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import dayjs from "dayjs";
import "dayjs/locale/cs";
import "dayjs/locale/de";
import "dayjs/locale/en-gb";
import "dayjs/locale/es";
import "dayjs/locale/fi";
import "dayjs/locale/fr";
import "dayjs/locale/nl";
import "dayjs/locale/pt";
import localizedFormat from "dayjs/plugin/localizedFormat";
import relativeTime from "dayjs/plugin/relativeTime";
import { router, Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { AppState, Image, Text, View } from "react-native";
import { t } from "../i18n";
import PageTitle from "../PageTitle";
import { listenTaps } from "../push";
import TourneyMenu from "../TourneyMenu";
import { useLanguage } from "../useLanguage";
import { followMyTeams } from "../useMyTeam";

dayjs.extend(localizedFormat);
dayjs.extend(relativeTime);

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
  "[uid]/team/index",
  "[uid]/team/[teamId]",
  "[uid]/chat",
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

const RootLayout = () => {
  const { chosen } = useLanguage();
  // once the navigation is ready. navigate: a page already open is not opened twice
  useEffect(() => {
    listenTaps((path) => router.navigate(`/${path}`));
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      {/* before the screens: the last one wins */}
      <StatusBar style="light" />
      <TourneyMenu>
        <Stack
          // a new language draws every text again
          key={chosen}
          screenOptions={{
            headerStyle: { backgroundColor: "#202644" },
            headerTintColor: "white",
            // an element: called as a function, its hook would belong to the header
            headerTitle: (props) => <PageTitle {...props} />,
            contentStyle: { backgroundColor: "#202644" },
          }}
        >
          <Stack.Screen
            name="index"
            options={{ title: "CJoli", headerTitle: HomeTitle }}
          />
          <Stack.Screen name="[uid]" options={{ title: "" }} />
          <Stack.Screen
            name="team/[teamId]"
            options={{ title: t("teamPage") }}
          />
          {TOURNEY_PAGES.map((name) => (
            <Stack.Screen
              key={name}
              name={name}
              options={{ title: "" }}
              unstable_requiredScreensBelow={["[uid]"]}
            />
          ))}
        </Stack>
      </TourneyMenu>
    </QueryClientProvider>
  );
};

export default RootLayout;
