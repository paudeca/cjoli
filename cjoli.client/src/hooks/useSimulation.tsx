import { useState } from "react";
import { useTranslation } from "react-i18next";
import * as cjoliService from "../services/cjoliService";
import { getTries, setTries, TriedScore } from "../services/triedScores";
import { useCJoli } from "./useCJoli";
import { useToast } from "./useToast";
import useUid from "./useUid";
import { useUser } from "./useUser";

const storageKey = "useEstimate";

// invented results in place of the real ones
export const useSimulation = () => {
  const { loadRanking } = useCJoli();
  const { userConfig, handleSaveUserConfig, isAdmin, isConnected } = useUser();
  const uid = useUid();
  const { t } = useTranslation();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(false);

  // the ranking of a connected user also counts the own forecasts
  const isOn =
    !!userConfig.useCustomEstimate ||
    (!isAdmin && sessionStorage.getItem(storageKey) == "true");

  const toggle = async (selected: boolean) => {
    const previous = sessionStorage.getItem(storageKey) ?? "false";
    setLoading(true);
    // until the tab is closed
    sessionStorage.setItem(storageKey, `${selected}`);
    if (!selected) setTries(uid, {});
    try {
      if (isConnected) {
        await handleSaveUserConfig({
          ...userConfig,
          useCustomEstimate: selected,
        });
      }
      if (!isAdmin) {
        loadRanking(await cjoliService.getRanking(uid));
      }
    } catch {
      sessionStorage.setItem(storageKey, previous);
      showToast(
        "danger",
        t("matchSheet.error", "Not saved, check the connection and try again"),
      );
    } finally {
      setLoading(false);
    }
  };

  const tries = isOn ? getTries(uid) : {};
  const saveTries = async (value: typeof tries) => {
    const previous = getTries(uid);
    setLoading(true);
    // also when only the account of the user has kept the simulation
    sessionStorage.setItem(storageKey, "true");
    setTries(uid, value);
    try {
      loadRanking(await cjoliService.getRanking(uid));
      return true;
    } catch {
      setTries(uid, previous);
      showToast(
        "danger",
        t("simulation.error", "Not calculated, check the connection"),
      );
      return false;
    } finally {
      setLoading(false);
    }
  };
  // without a score: back to the one of the robot
  const tryScore = (matchId: number, score?: TriedScore) => {
    const value = getTries(uid);
    if (score) value[matchId] = score;
    else delete value[matchId];
    return saveTries(value);
  };

  return {
    // kept by the account, but not yet by this tab
    isToResume:
      !!userConfig.useCustomEstimate &&
      sessionStorage.getItem(storageKey) == null,
    resume: () => saveTries(getTries(uid)),
    isOn,
    toggle,
    loading,
    tries,
    count: Object.keys(tries).length,
    tryScore,
    resetScores: () => saveTries({}),
  };
};
