import { Button, Spinner } from "@heroui/react";
import dayjs from "dayjs";
import { useState } from "react";
import { CheckCircleFill } from "react-bootstrap-icons";
import { Trans, useTranslation } from "react-i18next";
import ScoreStepper from "../../components/ScoreStepper";
import TeamName from "../../components/TeamName";
import { useCJoli } from "../../hooks/useCJoli";
import { Match } from "../../models";
import { Forecast } from "../../models/Forecast";
import { isValidScore } from "../match/matchSheet";

interface ForecastRowProps {
  match: Match;
  saved?: Forecast;
  // true when it is done
  onSave: (forecast: Forecast) => Promise<boolean>;
  onRemove: (matchId: number) => Promise<boolean>;
}

const ForecastRow = ({ match, saved, onSave, onRemove }: ForecastRowProps) => {
  const { getTeamInfo, getSquad } = useCJoli();
  const { t } = useTranslation();
  const [scoreA, setScoreA] = useState(`${saved?.scoreA ?? 0}`);
  const [scoreB, setScoreB] = useState(`${saved?.scoreB ?? 0}`);
  const [running, setRunning] = useState(false);

  const isFilled = isValidScore(scoreA) && isValidScore(scoreB);
  const forecast = {
    matchId: match.id,
    scoreA: Number(scoreA),
    scoreB: Number(scoreB),
  };
  const isSaved =
    isFilled &&
    saved?.scoreA == forecast.scoreA &&
    saved?.scoreB == forecast.scoreB;
  const needsWinner =
    match.shot && isFilled && forecast.scoreA == forecast.scoreB;

  const save = async () => {
    setRunning(true);
    await onSave(forecast);
    setRunning(false);
  };

  const remove = async () => {
    setRunning(true);
    if (await onRemove(match.id)) {
      setScoreA("0");
      setScoreB("0");
    }
    setRunning(false);
  };

  const sides = [
    ["A", match.positionIdA, scoreA, setScoreA],
    ["B", match.positionIdB, scoreB, setScoreB],
  ] as const;
  return (
    <li
      className="flex flex-col gap-2 py-3"
      data-testid={`forecast-${match.id}`}
    >
      <span className="text-sm text-gray-600">
        <b className="text-base text-black">{dayjs(match.time).format("LT")}</b>
        {[getSquad(match.squadId)?.name, match.location]
          .filter(Boolean)
          .map((label) => ` · ${label}`)}
      </span>
      {sides.map(([side, positionId, value, onChange]) => (
        <div key={side} className="flex items-center justify-between gap-2">
          <TeamName positionId={positionId} hideFavorite />
          <ScoreStepper
            name={getTeamInfo(positionId).name ?? ""}
            side={side}
            value={value}
            onChange={onChange}
          />
        </div>
      ))}
      {needsWinner && (
        <span className="text-sm text-gray-600">
          <Trans i18nKey="forecast.needsWinner">
            No draw here: the winner of the shootout gets one more goal
          </Trans>
        </span>
      )}
      <div className="flex items-center gap-2">
        {isSaved ? (
          <span
            role="status"
            className="flex min-h-10 flex-1 items-center justify-center gap-2 font-semibold text-green-700"
          >
            <CheckCircleFill />
            <Trans i18nKey="forecast.saved">Forecast saved</Trans>
          </span>
        ) : (
          <Button
            className="flex-1"
            onPress={save}
            isPending={running}
            isDisabled={!isFilled || needsWinner}
          >
            {running && <Spinner size="sm" color="current" />}
            {saved
              ? t("forecast.change", "Change my forecast")
              : t("forecast.confirm", "Confirm")}
          </Button>
        )}
        {saved && (
          <Button
            variant="outline"
            onPress={remove}
            isDisabled={running}
            aria-label={t(
              "forecast.removeOf",
              "Clear my forecast {{teamA}} - {{teamB}}",
              {
                teamA: getTeamInfo(match.positionIdA).name,
                teamB: getTeamInfo(match.positionIdB).name,
              },
            )}
          >
            <Trans i18nKey="forecast.remove">Clear</Trans>
          </Button>
        )}
      </div>
    </li>
  );
};

export default ForecastRow;
