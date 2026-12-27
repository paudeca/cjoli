import { ReactNode } from "react";
import {
  ChatLeftDots,
  GearWide,
  House,
  Images,
  ListOl,
  Tv,
} from "react-bootstrap-icons";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router-dom";
import useUid, { usePath } from "../../hooks/useUid";
import { useUser } from "../../hooks/useUser";

export interface MenuItem {
  id: string;
  label: string;
  icon: ReactNode;
  to: string;
  active: boolean;
  // shown in the bottom bar on mobile
  main?: boolean;
}

export const useMenu = (): MenuItem[] => {
  const uid = useUid();
  const path = usePath();
  const { isAdmin } = useUser();
  const { pathname } = useLocation();
  const { t } = useTranslation();

  if (!uid) {
    return [];
  }
  const items = [
    { id: "", label: t("menu.home", "Home"), icon: <House />, main: true },
    {
      id: "ranking",
      label: t("menu.ranking", "Ranking"),
      icon: <ListOl />,
      main: true,
    },
    {
      id: "gallery",
      label: t("menu.gallery", "Gallery"),
      icon: <Images />,
      main: true,
    },
    {
      id: "chat",
      label: t("menu.chat", "Chat"),
      icon: <ChatLeftDots />,
      main: true,
    },
    { id: "cast", label: t("menu.cast", "Cast"), icon: <Tv /> },
  ];
  if (isAdmin) {
    items.push({
      id: "setting",
      label: t("menu.setting", "Setting"),
      icon: <GearWide />,
    });
  }
  const page = pathname.slice(path.length).split("/")[0];
  return items.map((item) => ({
    ...item,
    to: `${path}${item.id}`,
    active: item.id ? page == item.id : ["", "phase"].includes(page),
  }));
};
