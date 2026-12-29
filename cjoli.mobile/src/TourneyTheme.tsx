import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useMemo, type ReactNode } from "react";
import type { Tourney } from "../../cjoli.client/src/models";
import { getTheme } from "./theme";
import { ThemeContext } from "./ThemeContext";

interface TourneyThemeProps {
  tourney: Tourney;
  myTeamId?: number;
  children: ReactNode;
}

// a screen with the colors of my team
const TourneyTheme = ({ tourney, myTeamId, children }: TourneyThemeProps) => {
  const theme = useMemo(
    () => getTheme(tourney.teams.find((team) => team.id == myTeamId)),
    [tourney, myTeamId],
  );
  return (
    <ThemeContext.Provider value={theme}>
      <Stack.Screen
        options={{
          headerStyle: { backgroundColor: theme.primary },
          headerTintColor: theme.onPrimary,
          contentStyle: { backgroundColor: theme.primary },
        }}
      />
      <StatusBar style={theme.onPrimary == "white" ? "light" : "dark"} />
      {children}
    </ThemeContext.Provider>
  );
};

export default TourneyTheme;
