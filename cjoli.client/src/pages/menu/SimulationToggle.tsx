import { Spinner, Switch } from "@heroui/react";
import { useEffect, useState } from "react";
import { Controller } from "react-bootstrap-icons";
import { Trans, useTranslation } from "react-i18next";
import { MyProgressBar } from "../../components/Loading";
import { useServer } from "../../hooks/useServer";
import { useSimulation } from "../../hooks/useSimulation";

const SimulationToggle = () => {
  const { isOn, toggle, loading } = useSimulation();
  const { register } = useServer();
  const { t } = useTranslation();
  const [started, setStarted] = useState(false);

  useEffect(() => {
    register("estimation", ({ started }) => setStarted(!!started));
  }, [register]);

  return (
    <Switch
      isSelected={isOn}
      onChange={toggle}
      aria-label={t("simulation.tooltip", "Simulation")}
      className="relative px-3 py-3 lg:px-2 lg:py-2"
    >
      <Switch.Content className="gap-2">
        <Switch.Control>
          <Switch.Thumb />
        </Switch.Control>
        {loading ? <Spinner size="sm" color="current" /> : <Controller />}
        <Trans i18nKey="simulation.tooltip">Simulation</Trans>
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
