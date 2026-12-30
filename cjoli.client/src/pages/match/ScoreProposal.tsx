import dayjs from "dayjs";
import { useTranslation } from "react-i18next";
import ButtonLoading from "../../components/ButtonLoading";
import { useCJoli } from "../../hooks/useCJoli";
import { useUser } from "../../hooks/useUser";
import { Match } from "../../models";
import EnterScoreButton from "./EnterScoreButton";
import { useSaveScore } from "./useSaveScore";

interface ScoreProposalProps {
  match: Match;
  // even when no team gave a score
  isAlwaysShown?: boolean;
}

// what happens to the scores already given
const useStatus = (match: Match, ownSource?: string) => {
  const { t } = useTranslation();
  if (match.scoreValidationTime) {
    return t("proposal.auto", {
      time: dayjs(match.scoreValidationTime).format("LT"),
      defaultValue: "Final at {{time}} without another answer",
    });
  }
  // this visitor is the one who has to confirm
  if (!match.scoreEntries?.some((e) => e.source == ownSource)) return undefined;
  return match.scoreEntries.length == 2
    ? t(
        "proposal.disputeHelp",
        "Correct your score, or the scoring table will decide",
      )
    : t(
        "proposal.waiting",
        "The other team or the scoring table has to confirm",
      );
};

// the scores given by the teams, for them and for the scoring table
const ScoreProposal = ({ match, isAlwaysShown }: ScoreProposalProps) => {
  const { getTeamInfo } = useCJoli();
  const { canScore } = useUser();
  const { save, ownSource, isForecast } = useSaveScore(match);
  const status = useStatus(match, ownSource);
  const { t } = useTranslation();

  const entries = match.scoreEntries ?? [];
  const isShown = canScore ? isAlwaysShown || entries.length > 0 : !isForecast;
  if (match.done || match.isEvent || !isShown) {
    return null;
  }
  const isDispute = entries.length == 2;
  const color = isDispute
    ? "border-red-600 bg-red-50"
    : "border-border bg-surface-secondary";

  return (
    <div
      className={`flex flex-col gap-2 text-sm ${entries.length ? `rounded-lg border p-2 ${color}` : ""}`}
      data-testid={`proposal-${match.id}`}
    >
      {isDispute && (
        <b className="text-red-700">
          {t("proposal.dispute", "The teams gave different scores")}
        </b>
      )}
      {entries.map(({ source, scoreA, scoreB }) => (
        <div key={source} className="flex items-center justify-between">
          <span className="min-w-0 break-words">
            {source == ownSource
              ? t("proposal.sent", "Score sent")
              : getTeamInfo(
                  source == "TeamA" ? match.positionIdA : match.positionIdB,
                ).name}{" "}
            :{" "}
            <b className="text-base whitespace-nowrap">
              {scoreA} - {scoreB}
            </b>
          </span>
          {source != ownSource && (
            <ButtonLoading
              onClick={async () => {
                await save({ scoreA, scoreB });
              }}
            >
              {t("proposal.good", "This is the right score")}
            </ButtonLoading>
          )}
        </div>
      ))}
      {status && <span>{status}</span>}
      <EnterScoreButton match={match} isFix={entries.length > 0} />
    </div>
  );
};

export default ScoreProposal;
