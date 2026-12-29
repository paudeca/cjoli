import { Button } from "@heroui/react";
import { Trans } from "react-i18next";
import { useSimulation } from "../../hooks/useSimulation";

const SimulationBanner = () => {
  const { isOn, toggle, loading } = useSimulation();
  if (!isOn) return null;
  return (
    <div
      role="status"
      data-testid="simulationBanner"
      className="mx-2 mb-3 flex items-center gap-3 rounded-xl bg-amber-300 px-3 py-2 font-semibold text-black md:mx-4"
    >
      <span className="min-w-0 flex-1">
        <Trans i18nKey="simulation.banner">
          Simulation: these results are invented
        </Trans>
      </span>
      <Button isPending={loading} onPress={() => toggle(false)}>
        <Trans i18nKey="simulation.stop">Stop</Trans>
      </Button>
    </div>
  );
};

export default SimulationBanner;
