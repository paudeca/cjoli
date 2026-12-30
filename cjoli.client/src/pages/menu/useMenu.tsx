import { ReactNode } from "react";
import {
  Bullseye,
  GearWide,
  Images,
  Robot,
  Trophy,
  Tv,
} from "react-bootstrap-icons";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router-dom";
import StarIcon from "../../components/StarIcon";
import { useCJoli } from "../../hooks/useCJoli";
import useUid, { usePath } from "../../hooks/useUid";
import { useUser } from "../../hooks/useUser";
import { isOpen } from "../forecast/upcoming";
import { hasForecasts } from "../rank/places";

export interface MenuItem {
  id: string;
  label: string;
  icon: ReactNode;
  to: string;
  active: boolean;
  // in the bar: at the bottom on mobile, else in the header
  main?: boolean;
}

export const useMenu = (): MenuItem[] => {
  const uid = useUid();
  const path = usePath();
  const { tourney, ranking, matches } = useCJoli();
  const { isAdmin, userConfig } = useUser();
  const { pathname } = useLocation();
  const { t } = useTranslation();

  if (!uid) {
    return [];
  }
  const team = tourney?.teams?.find((t) => t.id == userConfig.favoriteTeamId);
  const page = pathname.slice(path.length).replace(/\/$/, "");
  const items = [
    {
      id: "",
      label: t("menu.tourney", "Tourney"),
      icon: <Trophy />,
      main: true,
      active: page == "" || page.startsWith("phase/"),
    },
    {
      id: team ? `team/${team.id}` : "team",
      label: t("menu.myTeam", "My team"),
      icon: <StarIcon />,
      main: true,
    },
    {
      id: "gallery",
      label: t("menu.gallery", "Gallery"),
      icon: <Images />,
      main: true,
      active: page.split("/")[0] == "gallery",
    },
    ...(hasForecasts(ranking) || matches.some(isOpen)
      ? [
          {
            id: "forecast",
            label: t("menu.forecasts", "Forecasts"),
            icon: <Bullseye />,
            main: true,
          },
        ]
      : []),
    {
      id: "chat",
      label: t("menu.assistant", "Assistant"),
      icon: <Robot />,
    },
    { id: "cast", label: t("menu.cast", "Cast"), icon: <Tv /> },
    ...(isAdmin
      ? [
          {
            id: "setting",
            label: t("menu.setting", "Setting"),
            icon: <GearWide />,
          },
        ]
      : []),
  ];
  return items.map((item) => ({
    active: page == item.id,
    ...item,
    to: `${path}${item.id}`,
  }));
};
