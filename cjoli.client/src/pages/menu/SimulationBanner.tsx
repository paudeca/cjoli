import { Button } from "@heroui/react";
import { useEffect } from "react";
import { Trans, useTranslation } from "react-i18next";
import { useSimulation } from "../../hooks/useSimulation";

const SimulationBanner = () => {
  const { isOn, toggle, loading, count, resetScores, isToResume, resume } =
    useSimulation();
  useEffect(() => {
    if (isToResume) resume();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isToResume]);
  const { t } = useTranslation();
  if (!isOn) return null;
  return (
    <div
      role="status"
      data-testid="simulationBanner"
      className="mx-2 mb-3 flex flex-wrap items-center gap-3 rounded-xl bg-amber-300 px-3 py-2 font-semibold text-black md:mx-4"
    >
      <span className="min-w-0 flex-1">
        <Trans i18nKey="simulation.banner">
          Simulation: these results are invented
        </Trans>
        {count > 0 && (
          <span className="block font-normal">
            {t("simulation.changed", {
              count,
              defaultValue_one: "{{count}} score changed",
              defaultValue_other: "{{count}} scores changed",
            })}
          </span>
        )}
      </span>
      {count > 0 && (
        <Button
          variant="outline"
          className="border-black/50 text-black"
          isPending={loading}
          onPress={resetScores}
        >
          <Trans i18nKey="simulation.reset">Reset all</Trans>
        </Button>
      )}
      <Button isPending={loading} onPress={() => toggle(false)}>
        <Trans i18nKey="simulation.stop">Stop</Trans>
      </Button>
    </div>
  );
};

export default SimulationBanner;
