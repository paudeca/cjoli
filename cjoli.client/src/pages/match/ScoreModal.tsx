import { Button, Modal, Spinner } from "@heroui/react";
import { ReactNode, useState } from "react";
import { Dash, Plus } from "react-bootstrap-icons";
import { Trans, useTranslation } from "react-i18next";
import CounterInput from "../../components/CounterInput";
import { useCJoli } from "../../hooks/useCJoli";
import { useUser } from "../../hooks/useUser";
import BaseModal from "../../modals/BaseModal";
import { Match } from "../../models";
import { getSheetScore, isLiveMatch } from "./matchSheet";
import { useSaveScore } from "./useSaveScore";

type Side = "A" | "B";
const SIDES = ["A", "B"] as const;
const MAX = 100;

const isValid = (score: string) =>
  /^\d{1,3}$/.test(score) && Number(score) <= MAX;

interface StepperProps {
  name: string;
  side: Side;
  value: string;
  onChange: (value: string) => void;
}

const Stepper = ({ name, side, value, onChange }: StepperProps) => {
  const { t } = useTranslation();
  const count = Number(value) || 0;
  const className =
    "inline-flex size-12 cursor-pointer items-center justify-center rounded-full bg-gray-200 text-2xl hover:bg-gray-300 focus-visible:outline-2 focus-visible:outline-focus disabled:cursor-default disabled:opacity-40";
  return (
    <span className="flex shrink-0 items-center gap-1">
      <button
        type="button"
        className={className}
        aria-label={`-1 ${name}`}
        disabled={count == 0}
        onClick={() => onChange(`${count - 1}`)}
      >
        <Dash />
      </button>
      <input
        type="number"
        inputMode="numeric"
        min="0"
        max={MAX}
        aria-label={`${t("rank.score", "Score")} ${name}`}
        data-testid={`score${side}`}
        className="w-14 rounded-lg text-center text-3xl font-bold [appearance:textfield] focus:outline-2 focus:outline-focus [&::-webkit-inner-spin-button]:appearance-none"
        value={value}
        onFocus={(e) => e.target.select()}
        onChange={(e) => onChange(e.target.value)}
      />
      <button
        type="button"
        className={className}
        aria-label={`+1 ${name}`}
        disabled={count >= MAX}
        onClick={() => onChange(`${count + 1}`)}
      >
        <Plus />
      </button>
    </span>
  );
};

const Choice = ({
  isSelected,
  onPress,
  children,
}: {
  isSelected: boolean;
  onPress: () => void;
  children: ReactNode;
}) => (
  <Button
    variant={isSelected ? "primary" : "outline"}
    aria-pressed={isSelected}
    onPress={onPress}
    className="h-auto min-h-10 py-2 whitespace-normal"
  >
    {children}
  </Button>
);

const useOptions = (match: Match) => {
  const { tourney } = useCJoli();
  const { canScore } = useUser();
  const isOfficial = canScore && !match.isEvent;
  return {
    hasForfeit: isOfficial && !!tourney?.config?.hasForfeit,
    hasPenalty: isOfficial && !!tourney?.config?.hasPenalty,
  };
};

interface ScoreModalProps {
  match: Match;
  title: string;
  onClose: () => void;
}

const ScoreModal = ({ match, title, onClose }: ScoreModalProps) => {
  const { getTeamInfo } = useCJoli();
  const { save, ownSource } = useSaveScore(match);
  const { hasForfeit, hasPenalty } = useOptions(match);
  const [scores, setScores] = useState(() => {
    const entries = match.scoreEntries ?? [];
    const { scoreA, scoreB } =
      entries.find((e) => e.source == ownSource) ??
      (isLiveMatch(match) ? getSheetScore(match) : entries[0]) ??
      getSheetScore(match);
    return { A: `${scoreA}`, B: `${scoreB}` };
  });
  const [penalties, setPenalties] = useState({
    A: match.penaltyA ?? 0,
    B: match.penaltyB ?? 0,
  });
  const [forfeit, setForfeit] = useState<Side>();
  const [winner, setWinner] = useState<Side>();
  const [running, setRunning] = useState(false);

  const names = {
    A: getTeamInfo(match.positionIdA).name ?? "",
    B: getTeamInfo(match.positionIdB).name ?? "",
  };
  const isFilled = isValid(scores.A) && isValid(scores.B);
  const hasShootout =
    match.shot && !forfeit && isFilled && Number(scores.A) == Number(scores.B);

  const submit = async () => {
    // the winner of the shootout gets one more goal
    const getScore = (side: Side) =>
      forfeit
        ? 0
        : Number(scores[side]) + (hasShootout && winner == side ? 1 : 0);
    setRunning(true);
    const isSaved = await save({
      scoreA: getScore("A"),
      scoreB: getScore("B"),
      forfeitA: forfeit == "A",
      forfeitB: forfeit == "B",
      ...(hasPenalty && { penaltyA: penalties.A, penaltyB: penalties.B }),
    });
    setRunning(false);
    if (isSaved) onClose();
  };

  return (
    <BaseModal show onClose={onClose} title={title} isStatic>
      <Modal.Body className="flex flex-col gap-4 text-foreground">
        {SIDES.map((side) => (
          <div key={side} className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <b className="min-w-0 break-words">{names[side]}</b>
              {!forfeit && (
                <Stepper
                  name={names[side]}
                  side={side}
                  value={scores[side]}
                  onChange={(value) =>
                    setScores((s) => ({ ...s, [side]: value }))
                  }
                />
              )}
            </div>
            {(hasForfeit || hasPenalty) && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                {hasPenalty && (
                  <span className="flex items-center gap-2">
                    <Trans i18nKey="rank.penalty">Penalties</Trans>
                    <CounterInput
                      count={penalties[side]}
                      onChange={(count) =>
                        setPenalties((p) => ({ ...p, [side]: count }))
                      }
                    />
                  </span>
                )}
                {hasForfeit && (
                  <Choice
                    isSelected={forfeit == side}
                    onPress={() =>
                      setForfeit(forfeit == side ? undefined : side)
                    }
                  >
                    <Trans i18nKey="match.forfeit">Forfeit</Trans>
                  </Choice>
                )}
              </div>
            )}
          </div>
        ))}
        {hasShootout && (
          <div className="flex flex-col gap-2 rounded-xl bg-surface-secondary p-3">
            <b>
              <Trans i18nKey="match.shootoutWinner">
                Who wins the shootout?
              </Trans>
            </b>
            <div className="flex flex-wrap gap-2">
              {SIDES.map((side) => (
                <Choice
                  key={side}
                  isSelected={winner == side}
                  onPress={() => setWinner(side)}
                >
                  {names[side]}
                </Choice>
              ))}
            </div>
            <span className="text-sm text-gray-600">
              <Trans i18nKey="match.shootoutHelp">
                One more goal is added to the winner
              </Trans>
            </span>
          </div>
        )}
      </Modal.Body>
      <Modal.Footer>
        <Button variant="tertiary" onPress={onClose}>
          <Trans i18nKey="button.cancel">Cancel</Trans>
        </Button>
        <Button
          onPress={submit}
          isPending={running}
          isDisabled={!forfeit && (!isFilled || (hasShootout && !winner))}
        >
          {running && <Spinner size="sm" color="current" />}
          <Trans i18nKey="button.save">Save</Trans>
        </Button>
      </Modal.Footer>
    </BaseModal>
  );
};

export default ScoreModal;
