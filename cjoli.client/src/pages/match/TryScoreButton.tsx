import { Button, Modal, Spinner } from "@heroui/react";
import { useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import ScoreStepper from "../../components/ScoreStepper";
import TeamName from "../../components/TeamName";
import { useCJoli } from "../../hooks/useCJoli";
import { useSimulation } from "../../hooks/useSimulation";
import BaseModal from "../../modals/BaseModal";
import { Match } from "../../models";
import { isValidScore } from "./matchSheet";

interface TryScoreProps {
  match: Match;
}

const TryScoreModal = ({
  match,
  onClose,
}: TryScoreProps & { onClose: () => void }) => {
  const { getTeamInfo } = useCJoli();
  const { t } = useTranslation();
  const { tries, tryScore, loading } = useSimulation();
  const initial = match.userMatch ?? match.estimate;
  const [scoreA, setScoreA] = useState(`${initial?.scoreA ?? 0}`);
  const [scoreB, setScoreB] = useState(`${initial?.scoreB ?? 0}`);
  const isFilled = isValidScore(scoreA) && isValidScore(scoreB);
  const needsWinner =
    match.shot && isFilled && Number(scoreA) == Number(scoreB);
  const save = async (score?: { scoreA: number; scoreB: number }) => {
    if (await tryScore(match.id, score)) onClose();
  };
  const sides = [
    ["A", match.positionIdA, scoreA, setScoreA],
    ["B", match.positionIdB, scoreB, setScoreB],
  ] as const;
  return (
    <BaseModal
      show
      onClose={onClose}
      title={t("simulation.whatIf", "What if…?")}
      isStatic
    >
      <Modal.Body className="flex flex-col gap-4 text-foreground">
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
        <span className="text-sm text-gray-600">
          <Trans i18nKey="simulation.notSaved">
            Only for you: nothing is saved
          </Trans>
        </span>
      </Modal.Body>
      <Modal.Footer className="flex-wrap">
        {tries[match.id] ? (
          <Button
            variant="tertiary"
            isDisabled={loading}
            onPress={() => save()}
          >
            <Trans i18nKey="simulation.robotScore">
              Back to the robot&apos;s score
            </Trans>
          </Button>
        ) : (
          <Button variant="tertiary" onPress={onClose}>
            <Trans i18nKey="button.cancel">Cancel</Trans>
          </Button>
        )}
        <Button
          isPending={loading}
          isDisabled={!isFilled || needsWinner}
          onPress={() =>
            save({ scoreA: Number(scoreA), scoreB: Number(scoreB) })
          }
        >
          {loading && <Spinner size="sm" color="current" />}
          <Trans i18nKey="simulation.try">See what it changes</Trans>
        </Button>
      </Modal.Footer>
    </BaseModal>
  );
};

// native button like EnterScoreButton: there is one by match
const TryScoreButton = ({ match }: TryScoreProps) => {
  const { tries } = useSimulation();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        data-testid={`try-m${match.id}`}
        className="inline-flex min-h-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-gray-400 bg-white px-3 text-sm font-semibold text-black hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        onClick={() => setOpen(true)}
      >
        {tries[match.id] ? (
          <Trans i18nKey="simulation.myScore">My score</Trans>
        ) : (
          <Trans i18nKey="simulation.whatIf">What if…?</Trans>
        )}
      </button>
      {open && <TryScoreModal match={match} onClose={() => setOpen(false)} />}
    </>
  );
};

export default TryScoreButton;
