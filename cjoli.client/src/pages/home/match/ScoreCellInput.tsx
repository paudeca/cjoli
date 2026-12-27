import { Button } from "@heroui/react";
import { ChevronDown } from "react-bootstrap-icons";
import { Match } from "../../../models";
import { useUser } from "../../../hooks/useUser";
import { Trans, useTranslation } from "react-i18next";
import { useCJoli } from "../../../hooks/useCJoli";
import CounterInput from "../../../components/CounterInput";
import CJoliPopover from "../../../components/CJoliPopover";
import { getSheetScore, isLiveMatch } from "../../match/matchSheet";
import { useMatchRow } from "./useMatchRow";

interface ScoreCellInputProps {
  match: Match;
  team: "A" | "B";
}

const ScoreCellInput = ({ match, team }: ScoreCellInputProps) => {
  const { isAdmin, userConfig } = useUser();
  const { tourney, getTeamInfo } = useCJoli();
  const { register, saveMatch, updateMatch } = useMatchRow();
  const { t } = useTranslation();
  const isA = team == "A";
  // an empty field saves the score of the sheet
  const hint = isLiveMatch(match) ? getSheetScore(match) : match.estimate;
  const id = `m${match.id}.score${team}`;
  const { name } = getTeamInfo(isA ? match.positionIdA : match.positionIdB);
  const hasOption =
    isAdmin &&
    (tourney?.config?.hasForfeit || tourney?.config?.hasPenalty) &&
    !userConfig.useCustomEstimate &&
    !match.isEvent;

  return (
    <span className="inline-flex h-11 shrink-0 overflow-hidden rounded-lg border border-gray-400 bg-white focus-within:outline-2 focus-within:outline-focus md:h-9">
      <input
        type="number"
        inputMode="numeric"
        min="0"
        max="100"
        aria-label={`${t("rank.score", "Score")} ${name ?? team}`}
        className="w-14 md:w-11 lg:w-14 text-center text-lg font-semibold outline-none [appearance:textfield] md:text-base [&::-webkit-inner-spin-button]:appearance-none"
        {...register(id)}
        placeholder={(isA ? hint?.scoreA : hint?.scoreB)?.toString()}
        data-testid={id}
      />
      {hasOption && (
        <CJoliPopover
          label={`${t("rank.penalty", "Penalties")} ${name ?? team}`}
          trigger={<ChevronDown />}
          className="w-9 border-l border-gray-300 bg-gray-100 md:w-7"
        >
          <div className="flex flex-col items-start gap-3">
            {tourney?.config.hasForfeit && (
              <Button
                variant="danger-soft"
                data-testid={`${id}.forfeit`}
                onPress={() =>
                  saveMatch({
                    ...match,
                    forfeitA: isA,
                    forfeitB: !isA,
                    scoreA: 0,
                    scoreB: 0,
                  })
                }
              >
                <Trans i18nKey="match.forfeit">Forfeit</Trans>
              </Button>
            )}
            {tourney?.config.hasPenalty && (
              <CounterInput
                count={isA ? match.penaltyA : match.penaltyB}
                onChange={(count) =>
                  updateMatch({
                    ...match,
                    [isA ? "penaltyA" : "penaltyB"]: count,
                  })
                }
              />
            )}
          </div>
        </CJoliPopover>
      )}
    </span>
  );
};

export default ScoreCellInput;
