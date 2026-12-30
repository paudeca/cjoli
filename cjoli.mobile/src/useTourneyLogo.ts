import { useQuery } from "@tanstack/react-query";
import type { Tourney } from "../../cjoli.client/src/models";
import { teamsQuery, URL } from "./api";
import { findHostLogo } from "./tourneys";

// the address of the logo of the club which hosts it
export const useTourneyLogo = (tourney?: Tourney) => {
  const { data: teams } = useQuery(teamsQuery);
  const logo = tourney && findHostLogo(tourney, teams);
  return logo?.startsWith("/") ? URL + logo : logo;
};
