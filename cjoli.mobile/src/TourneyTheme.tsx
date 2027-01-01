import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import type { ReactNode } from "react";
import type { Tourney } from "../../cjoli.client/src/models";
import { ThemeContext } from "./ThemeContext";
import { useTourneyTheme } from "./useTourneyTheme";

interface TourneyThemeProps {
  tourney: Tourney;
  myTeamId?: number;
  children: ReactNode;
}

// a screen with the colors of my team, else of the club which hosts the tourney
const TourneyTheme = ({ tourney, myTeamId, children }: TourneyThemeProps) => {
  const theme = useTourneyTheme(tourney, myTeamId);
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
