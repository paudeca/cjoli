import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Match } from "../../models";
import ScoreModal from "./ScoreModal";
import { useSaveScore } from "./useSaveScore";

interface EnterScoreButtonProps {
  match: Match;
  // a score is already given
  isFix?: boolean;
}

// native button like IconButton: there is one by match
const EnterScoreButton = ({ match, isFix }: EnterScoreButtonProps) => {
  const { isForecast } = useSaveScore(match);
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const title = isForecast
    ? t("match.enterForecast", "My forecast")
    : t("match.enterScore", "Enter the score");
  return (
    <>
      <button
        type="button"
        data-testid={`btn-m${match.id}`}
        className={`inline-flex min-h-10 shrink-0 cursor-pointer items-center justify-center rounded-full px-4 text-sm font-semibold hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${isFix ? "border border-gray-400 bg-white text-black" : "bg-accent text-accent-foreground"}`}
        onClick={() => setOpen(true)}
      >
        {isFix ? t("proposal.fix", "Correct") : title}
      </button>
      {open && (
        <ScoreModal
          match={match}
          title={title}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
};

export default EnterScoreButton;
