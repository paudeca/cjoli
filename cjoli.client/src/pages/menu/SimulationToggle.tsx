import { Spinner, Switch } from "@heroui/react";
import { useEffect, useState } from "react";
import { Controller } from "react-bootstrap-icons";
import { Trans, useTranslation } from "react-i18next";
import { MyProgressBar } from "../../components/Loading";
import { useCJoli } from "../../hooks/useCJoli";
import { useServer } from "../../hooks/useServer";
import useUid from "../../hooks/useUid";
import { useUser } from "../../hooks/useUser";
import * as cjoliService from "../../services/cjoliService";

const SimulationToggle = () => {
  const { loadRanking } = useCJoli();
  const { userConfig, handleSaveUserConfig, isAdmin } = useUser();
  const uid = useUid();
  const { register } = useServer();
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    register("estimation", ({ started }) => setStarted(!!started));
  }, [register]);

  const useEstimate = isAdmin
    ? userConfig.useCustomEstimate
    : localStorage.getItem("useEstimate") == "true";

  const onChange = async (selected: boolean) => {
    setLoading(true);
    localStorage.setItem("useEstimate", `${selected}`);
    if (isAdmin) {
      await handleSaveUserConfig({
        ...userConfig,
        useCustomEstimate: selected,
      });
    } else {
      loadRanking(await cjoliService.getRanking(uid));
    }
    setLoading(false);
  };

  return (
    <Switch
      isSelected={!!useEstimate}
      onChange={onChange}
      aria-label={t("simulation.tooltip", "Simulation")}
      className="relative py-2"
    >
      <Switch.Content className="gap-2">
        <Switch.Control>
          <Switch.Thumb />
        </Switch.Control>
        {loading ? <Spinner size="sm" color="current" /> : <Controller />}
        <span className="hidden sm:inline">
          <Trans i18nKey="simulation.tooltip">Simulation</Trans>
        </span>
      </Switch.Content>
      {started && (
        <span className="absolute inset-x-0 bottom-0">
          <MyProgressBar />
        </span>
      )}
    </Switch>
  );
};

export default SimulationToggle;
