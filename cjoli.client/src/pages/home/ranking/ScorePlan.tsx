import { useTranslation } from "react-i18next";
import { useCJoli } from "../../../hooks/useCJoli";
import { usePlace } from "../../../hooks/usePlace";
import { getPlan } from "./plan";
import { ScoreTable } from "./points";

// the best place a team can still get, and how
const ScorePlan = ({ tourney, squads, scores, index }: ScoreTable) => {
  const { t } = useTranslation();
  const { getTeamInfo } = useCJoli();
  const getPlaceName = usePlace();
  const plan = getPlan(tourney, squads, [scores, index]);
  if (!plan) return null;
  const { place, enough, limits, canTie } = plan;
  const results =
    enough &&
    [
      enough.wins > 0 && t("team.win", { count: enough.wins }),
      enough.draws > 0 && t("team.draw", { count: enough.draws }),
    ]
      .filter(Boolean)
      .join(" + ");
  const rivals = limits.map(({ positionId, against, points, count }) => {
    const team = getTeamInfo(positionId).name;
    if (!against) return t("ranking.rivalLimit", { team, points, count });
    const other = getTeamInfo(against).name;
    return points >= tourney.config.neutral
      ? t("ranking.rivalNoWin", { team, other })
      : t("ranking.rivalLose", { team, other });
  });
  return (
    <div className="mt-2 border-t border-separator pt-2" data-testid="plan">
      <div className="flex justify-between gap-3 font-bold">
        <span>{t("ranking.bestPlace", "Best place possible")}</span>
        <span>{getPlaceName(place)}</span>
      </div>
      {enough ? (
        <div>
          {results
            ? t("ranking.placeEnough", { results })
            : t("ranking.placeSure", "Place already secured")}
        </div>
      ) : (
        <>
          {t("ranking.winAll", "It must win everything left, and:")}
          <ul className="list-disc pl-5">
            {(rivals.length > 0
              ? rivals
              : [
                  t(
                    "ranking.otherResults",
                    "the results of the other teams must help",
                  ),
                ]
            ).map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ul>
        </>
      )}
      {canTie && (
        <p className="mt-1 text-xs text-gray-600">
          {t(
            "ranking.tieRules",
            "With the same points, the rules of the tourney rank the teams.",
          )}
        </p>
      )}
    </div>
  );
};

export default ScorePlan;
