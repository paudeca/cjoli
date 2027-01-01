import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import type { Tourney } from "../../cjoli.client/src/models";
import { teamsQuery } from "./api";
import { getTheme } from "./theme";
import { findHost } from "./tourneys";

// the colors of my team, else of the club which hosts the tourney
export const useTourneyTheme = (tourney: Tourney, myTeamId?: number) => {
  const { data: clubs } = useQuery(teamsQuery);
  return useMemo(
    () =>
      getTheme(
        tourney.teams.find((team) => team.id == myTeamId) ??
          findHost(tourney, clubs),
      ),
    [tourney, myTeamId, clubs],
  );
};
