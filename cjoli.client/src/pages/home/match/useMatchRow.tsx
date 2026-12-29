import { MouseEvent, useContext } from "react";
import { useNavigate } from "react-router-dom";
import dayjs from "dayjs";
import { MatchRowContext } from "./MatchRowContext";
import { usePath } from "../../../hooks/useUid";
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
  const { match, modeCast, isSimulation, done } = useMatchRow();
  const { isAdmin, isConnected, canScore: hasRights } = useUser();
  const isLive = isLiveMatch(match);
  const canScore = !modeCast && hasRights;
  return {
    isLive,
    showScore: done || (isLive && !canScore),
    canEdit:
      !modeCast &&
      (canScore || !isLive) &&
      (canScore ||
        isAdmin ||
        (isConnected &&
          !match.isEvent &&
          match.time > dayjs().format("YYYY-MM-DDTHH:mm:ss"))),
    canDelete:
      !modeCast &&
      (canScore || isAdmin || (isConnected && isSimulation && !match.done)),
  };
};

export const useOpenSheet = () => {
  const { match } = useMatchRow();
  const path = usePath();
  const navigate = useNavigate();
  return () => navigate(`${path}match/${match.id}`);
};

// the whole match opens its sheet, unless there are scores to enter in it
export const useMatchLink = () => {
  const { match, modeCast } = useMatchRow();
  const { canEdit, canDelete } = useMatchRights();
  const open = useOpenSheet();
  if (modeCast || match.isEvent || canEdit || canDelete) {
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
