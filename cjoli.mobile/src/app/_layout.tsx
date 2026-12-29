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
import { AppState } from "react-native";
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
          contentStyle: { backgroundColor: "#202644" },
        }}
      >
        <Stack.Screen name="index" options={{ title: "CJoli" }} />
        <Stack.Screen name="[uid]" options={{ title: "" }} />
      </Stack>
    </QueryClientProvider>
  );
};

export default RootLayout;
