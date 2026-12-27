import { useContext } from "react";
import dayjs from "dayjs";
import { MatchRowContext } from "./MatchRowContext";
import { useUser } from "../../../hooks/useUser";

export const useMatchRow = () => {
  const ctx = useContext(MatchRowContext);
  if (!ctx) {
    throw new Error("useMatchRow has to be used within <MatchRowProvider>");
  }
  return ctx;
};

export const useMatchRights = () => {
  const { match, modeCast, isSimulation } = useMatchRow();
  const { isAdmin, isConnected } = useUser();
  return {
    canEdit:
      !modeCast &&
      (isAdmin ||
        (isConnected &&
          !match.isEvent &&
          match.time > dayjs().format("YYYY-MM-DDTHH:mm:ss"))),
    canDelete:
      !modeCast && (isAdmin || (isConnected && isSimulation && !match.done)),
  };
};
