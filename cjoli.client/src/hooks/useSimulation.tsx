import { useState } from "react";
import { useTranslation } from "react-i18next";
import * as cjoliService from "../services/cjoliService";
import { useCJoli } from "./useCJoli";
import { useToast } from "./useToast";
import useUid from "./useUid";
import { useUser } from "./useUser";

const storageKey = "useEstimate";

// invented results in place of the real ones
export const useSimulation = () => {
  const { loadRanking } = useCJoli();
  const { userConfig, handleSaveUserConfig, isAdmin } = useUser();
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
    try {
      if (isAdmin || (!selected && userConfig.useCustomEstimate)) {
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

  return { isOn, toggle, loading };
};
