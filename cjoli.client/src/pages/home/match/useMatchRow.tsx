import { useContext } from "react";
import dayjs from "dayjs";
import { MatchRowContext } from "./MatchRowContext";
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
  const { isAdmin, isConnected, userConfig } = useUser();
  const isLive = isLiveMatch(match);
  // in simulation an admin saves a forecast, not the real score
  const canScore = !modeCast && isAdmin && !userConfig.useCustomEstimate;
  return {
    isLive,
    canScore,
    showScore: done || (isLive && !canScore),
    canEdit:
      !modeCast &&
      (canScore || !isLive) &&
      (isAdmin ||
        (isConnected &&
          !match.isEvent &&
          match.time > dayjs().format("YYYY-MM-DDTHH:mm:ss"))),
    canDelete:
      !modeCast && (isAdmin || (isConnected && isSimulation && !match.done)),
  };
};
