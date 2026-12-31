import { useTranslation } from "react-i18next";

// dashed and without the colors of a result: not a real score
const SimulatedScore = ({ score }: { score?: number }) => {
  const { t } = useTranslation();
  return (
    <span
      title={t("match.simulated", "Simulated result")}
      className="inline-flex min-w-8 justify-center rounded-lg border border-dashed border-amber-800 px-1 text-lg text-amber-800"
    >
      {score}
    </span>
  );
};

export default SimulatedScore;
