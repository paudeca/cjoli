import { useQuery } from "@tanstack/react-query";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useMemo, type ReactNode } from "react";
import type { Tourney } from "../../cjoli.client/src/models";
import { teamsQuery } from "./api";
import { getTheme } from "./theme";
import { ThemeContext } from "./ThemeContext";
import { findHost } from "./tourneys";

interface TourneyThemeProps {
  tourney: Tourney;
  myTeamId?: number;
  children: ReactNode;
}

// a screen with the colors of my team, else of the club which hosts the tourney
const TourneyTheme = ({ tourney, myTeamId, children }: TourneyThemeProps) => {
  const { data: clubs } = useQuery(teamsQuery);
  const theme = useMemo(
    () =>
      getTheme(
        tourney.teams.find((team) => team.id == myTeamId) ??
          findHost(tourney, clubs),
      ),
    [tourney, myTeamId, clubs],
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
