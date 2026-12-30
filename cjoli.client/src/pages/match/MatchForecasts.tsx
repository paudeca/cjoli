import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import BetScoreBadge from "../../components/BetScoreBadge";
import Collapsible from "../../components/Collapsible";
import { useCJoli } from "../../hooks/useCJoli";
import useUid from "../../hooks/useUid";
import { useUser } from "../../hooks/useUser";
import { Match } from "../../models";
import { MatchForecast } from "../../models/Forecast";
import * as forecastService from "../../services/forecastService";
import { isOpen } from "../forecast/upcoming";

// what the players saw, and the points they won
const MatchForecasts = ({ match }: { match: Match }) => {
  const { getTeamInfo } = useCJoli();
  const { user } = useUser();
  const uid = useUid();
  const { t } = useTranslation();
  const { data: forecasts = [] } = useQuery({
    // the points follow the score
    queryKey: [
      "getMatchForecasts",
      uid,
      match.id,
      match.done,
      match.scoreA,
      match.scoreB,
    ],
    queryFn: () => forecastService.getMatchForecasts(uid, match.id),
    enabled: !isOpen(match),
  });
  if (forecasts.length == 0) return null;

  const getOpinion = (
    key: string,
    isFor: (diff: number) => boolean,
    getLabel: (percent: number) => string,
  ) => {
    const count = forecasts.filter((f) => isFor(f.scoreA - f.scoreB)).length;
    const percent = Math.round((100 * count) / forecasts.length);
    return { key, count, label: getLabel(percent) };
  };
  const getWin = (positionId: number) => (percent: number) =>
    t("forecast.sawWin", {
      percent,
      team: getTeamInfo(positionId, undefined, false).name,
      defaultValue: "{{percent}}% saw {{team}} win",
      interpolation: { escapeValue: false },
    });
  const opinions = [
    getOpinion("A", (diff) => diff > 0, getWin(match.positionIdA)),
    getOpinion("B", (diff) => diff < 0, getWin(match.positionIdB)),
    getOpinion(
      "draw",
      (diff) => diff == 0,
      (percent) =>
        t("forecast.sawDraw", {
          percent,
          defaultValue: "{{percent}}% saw a draw",
        }),
    ),
  ]
    .filter(({ count }) => count > 0)
    .sort((a, b) => b.count - a.count);
  const mine = forecasts.find((f) => f.userId == user?.id);

  const renderScore = (forecast: MatchForecast) => (
    <span className="flex shrink-0 items-center font-bold whitespace-nowrap">
      {forecast.scoreA} – {forecast.scoreB}
      {match.done && <BetScoreBadge score={forecast.betScore} />}
    </span>
  );
  return (
    <section data-testid="matchForecasts">
      <h2 className="mb-1 text-lg font-semibold text-team-title">
        {t("menu.forecasts", "Forecasts")}
      </h2>
      {mine && (
        <div className="mb-2 flex items-center justify-between gap-2 rounded-lg bg-surface-secondary px-3 py-2">
          {t("forecast.yours", "Your forecast")}
          {renderScore(mine)}
        </div>
      )}
      <ul className="mb-2">
        {opinions.map(({ key, label }, i) => (
          <li key={key} className={i ? "text-gray-600" : "font-semibold"}>
            {label}
          </li>
        ))}
      </ul>
      <Collapsible
        title={t("forecast.all", {
          count: forecasts.length,
          defaultValue_one: "{{count}} forecast",
          defaultValue_other: "{{count}} forecasts",
        })}
      >
        <ul className="divide-y divide-separator">
          {forecasts.map((forecast) => (
            <li
              key={forecast.userId}
              className="flex items-center justify-between gap-2 py-2"
            >
              <span className="min-w-0 break-words">{forecast.login}</span>
              {renderScore(forecast)}
            </li>
          ))}
        </ul>
      </Collapsible>
    </section>
  );
};

export default MatchForecasts;
