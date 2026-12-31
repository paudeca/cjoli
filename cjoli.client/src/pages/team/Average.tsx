import dayjs from "dayjs";
import { Trans, useTranslation } from "react-i18next";
import { Score } from "../../models";
import { getAverage, getStrengths } from "./averages";
import { StatKey } from "./statValues";

interface AverageProps {
  score: Score;
  // all the teams together
  all?: Score;
}

// the mark is the average. The text under it says the same to the screen readers
export const AverageBar = ({
  statKey,
  score,
  all,
}: AverageProps & { statKey: StatKey }) => {
  const stat = getAverage(statKey, score, all);
  if (!stat) return null;
  return (
    <span
      aria-hidden
      data-testid={`average-${statKey}`}
      className="relative my-1.5 block h-2 rounded bg-gray-200"
    >
      <span
        className={`block h-2 rounded ${stat.isBetter ? "bg-win" : "bg-draw"}`}
        style={{ width: `${stat.value * 100}%` }}
      />
      <span
        className="absolute -top-1 -ml-px h-4 w-0.5 bg-black"
        style={{ left: `${stat.average * 100}%` }}
      />
    </span>
  );
};

export const Strengths = ({ score, all }: AverageProps) => {
  const { t } = useTranslation();
  const strengths = getStrengths(score, all);
  if (strengths.length == 0) return null;
  const getLabel = ({ key, factor }: (typeof strengths)[number]) => {
    if (factor === undefined) {
      return t("team.noGoalAgainst", "Defence: no goal conceded");
    }
    const value = factor.toLocaleString(dayjs.locale(), {
      maximumFractionDigits: 1,
    });
    return key == "attack"
      ? t("team.strongAttack", { value })
      : t("team.strongDefence", { value });
  };
  return (
    <div className="mb-4" data-testid="strengths">
      <h3 className="mb-2 font-semibold">
        <Trans i18nKey="team.strengths">Strengths</Trans>
      </h3>
      <ul className="flex flex-wrap gap-2 text-sm">
        {strengths.map((strength) => (
          <li
            key={strength.key}
            className="rounded-lg bg-green-100 px-3 py-1.5 text-green-900"
          >
            {getLabel(strength)}
          </li>
        ))}
      </ul>
    </div>
  );
};
