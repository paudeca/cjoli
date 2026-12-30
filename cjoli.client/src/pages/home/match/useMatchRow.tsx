import { MouseEvent, useContext } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import dayjs from "dayjs";
import { MatchRowContext } from "./MatchRowContext";
import { usePath } from "../../../hooks/useUid";
import { useSimulation } from "../../../hooks/useSimulation";
import { useUser } from "../../../hooks/useUser";
import { isLiveMatch } from "../../match/matchSheet";

export const useMatchRow = () => {
  const ctx = useContext(MatchRowContext);
  if (!ctx) {
    throw new Error("useMatchRow has to be used within <MatchRowProvider>");
  }
  return ctx;
};

export const useMatchRights = () => {
  const { match, isSimulation, done } = useMatchRow();
  const { isAdmin, isConnected, canScore } = useUser();
  // the forecasts have their own page: here they only change the simulation
  const { isOn } = useSimulation();
  const isLive = isLiveMatch(match);
  return {
    isLive,
    showScore: done || (isLive && !canScore),
    canEdit:
      (canScore || !isLive) &&
      (canScore ||
        (isAdmin && match.isEvent) ||
        (isConnected &&
          isOn &&
          !match.isEvent &&
          match.time > dayjs().format("YYYY-MM-DDTHH:mm:ss"))),
    canDelete:
      canScore || isAdmin || (isConnected && isSimulation && !match.done),
  };
};

// in simulation, only the forecast is removed
export const useClearWarning = () => {
  const { match } = useMatchRow();
  const { canScore } = useUser();
  const { t } = useTranslation();
  return canScore && match.matchEvents?.length
    ? t(
        "match.clearSheet",
        "The match sheet will also be emptied: goals, penalties and notes. This cannot be undone.",
      )
    : undefined;
};

export const useOpenSheet = () => {
  const { match } = useMatchRow();
  const path = usePath();
  const navigate = useNavigate();
  return () => navigate(`${path}match/${match.id}`);
};

// the whole match opens its sheet, unless there are scores to enter in it
export const useMatchLink = () => {
  const { match } = useMatchRow();
  const { canEdit, canDelete } = useMatchRights();
  const open = useOpenSheet();
  if (match.isEvent || canEdit || canDelete) {
    return undefined;
  }
  return {
    className: "cursor-pointer hover:bg-black/5",
    onClick: (e: MouseEvent) => {
      // not from a popover, which is elsewhere in the page
      if (e.currentTarget.contains(e.target as Node)) open();
    },
  };
};
