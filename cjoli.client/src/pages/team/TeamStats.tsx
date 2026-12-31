import { Trans, useTranslation } from "react-i18next";
import { useCJoli } from "../../hooks/useCJoli";
import { usePlace } from "../../hooks/usePlace";
import useUid from "../../hooks/useUid";
import { Score, Team } from "../../models";
import { AverageBar, Strengths } from "./Average";
import { getRatio, hasRank, StatKey } from "./statValues";

const MEDALS = ["🥇 ", "🥈 ", "🥉 "];

const TeamStats = ({ team }: { team: Team }) => {
  const { tourney, modeScore, getScoreForTeam, getScoreAllTeams } = useCJoli();
  const { t } = useTranslation();
  const getPlaceName = usePlace();
  const uid = useUid();
  // all the seasons, out of a tourney
  const mode =
    uid || typeof modeScore == "object"
      ? modeScore
      : { seasons: [], categories: [] };
  const score = getScoreForTeam(mode, team);
  const all = getScoreAllTeams(mode);

  if (!score?.game) {
    return (
      <p className="py-4 text-center text-gray-600">
        <Trans i18nKey="match.none">No match</Trans>
      </p>
    );
  }
  const tiles: { key: StatKey; label: string }[] = [
    { key: "game", label: t("rank.game", "Games played") },
    { key: "win", label: t("rank.win", "Victories") },
    { key: "neutral", label: t("rank.neutral", "Drawn games") },
    { key: "loss", label: t("rank.loss", "Defeats") },
  ];
  const rows: { key: StatKey; label: string }[] = [
    { key: "goalFor", label: t("rank.goalFor", "Goals for") },
    { key: "goalAgainst", label: t("rank.goalAgainst", "Goals against") },
    { key: "goalDiff", label: t("rank.goalDiff", "Goal average") },
    { key: "shutOut", label: t("rank.shutOut", "ShutOut") },
  ];
  if (tourney?.config?.hasPenalty && modeScore == "tourney") {
    rows.push({ key: "penalty", label: t("rank.penalty", "Penalties") });
  }
  const perMatch = (key: StatKey, value: Score) =>
    getRatio(key, value, t("team.perMatch", "per match"));

  return (
    <div className="w-full">
      <Strengths score={score} all={all} />
      <dl className="grid grid-cols-4 gap-2 text-center">
        {tiles.map(({ key, label }) => (
          <div
            key={key}
            data-testid={`stat-${key}`}
            className="flex min-w-0 flex-col rounded-xl bg-surface-secondary p-2"
          >
            <dt className="order-2 text-xs break-words text-gray-600 md:text-sm">
              {label}
            </dt>
            <dd className="text-2xl font-bold">{score[key]}</dd>
            {key != "game" && (
              <dd className="text-sm text-gray-600">{perMatch(key, score)}</dd>
            )}
          </div>
        ))}
      </dl>
      <ul className="mt-4 divide-y divide-separator">
        {uid && modeScore == "tourney" && (
          <li className="flex min-h-11 items-center justify-between py-2">
            {t("rank.total", "Points")}
            <b className="text-lg">{score.total}</b>
          </li>
        )}
        {rows.map(({ key, label }) => (
          <li
            key={key}
            data-testid={`stat-${key}`}
            className="flex min-h-11 items-center gap-3 py-2"
          >
            <span className="min-w-0 flex-1">
              {label}
              <AverageBar statKey={key} score={score} all={all} />
              <span className="block text-sm text-gray-600">
                {perMatch(key, score)}
                {/* always 0 for all the teams together */}
                {!!all?.game && key != "goalDiff" && (
                  <>
                    {" · "}
                    <Trans i18nKey="team.average">Average</Trans> :{" "}
                    {getRatio(key, all, "")}
                  </>
                )}
              </span>
            </span>
            {hasRank(key, score) && (
              <span className="text-gray-600">
                {MEDALS[score.ranks[key].rank]}
                {getPlaceName(score.ranks[key].rank + 1)}
              </span>
            )}
            <b className="min-w-10 text-right text-lg">{score[key]}</b>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default TeamStats;
