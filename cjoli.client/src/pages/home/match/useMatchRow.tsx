import { MouseEvent, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { MatchRowContext } from "./MatchRowContext";
import { usePath } from "../../../hooks/useUid";
import { useSimulation } from "../../../hooks/useSimulation";
import { useUser } from "../../../hooks/useUser";
import { isLiveMatch } from "../../match/matchSheet";
import { useSheetLoss } from "../../match/useSheetLoss";

export const useMatchRow = () => {
  const ctx = useContext(MatchRowContext);
  if (!ctx) {
    throw new Error("useMatchRow has to be used within <MatchRowProvider>");
  }
  return ctx;
};

export const useMatchRights = () => {
  const { match, isSimulation, done, teamA, teamB } = useMatchRow();
  const { isAdmin, isConnected, canScore } = useUser();
  const { isOn } = useSimulation();
  const isLive = isLiveMatch(match);
  return {
    isLive,
    showScore: done || (isLive && !canScore),
    canEdit: canScore || (isAdmin && !!match.isEvent && !isLive),
    // the forecasts have their own page: here, nothing is saved
    canTry:
      isOn &&
      !canScore &&
      !match.done &&
      !match.isEvent &&
      !isLive &&
      !!teamA &&
      !!teamB,
    canDelete:
      canScore || isAdmin || (isConnected && isSimulation && !match.done),
  };
};

// in simulation, only the forecast is removed
export const useClearWarning = () => {
  const { match } = useMatchRow();
  const { canScore } = useUser();
  const loss = useSheetLoss(match);
  return canScore && match.matchEvents?.length ? loss : undefined;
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
  const { canEdit, canDelete, canTry } = useMatchRights();
  const open = useOpenSheet();
  if (match.isEvent || canEdit || canDelete || canTry) {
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
