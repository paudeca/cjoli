import dayjs from "dayjs";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import ButtonLoading from "../../components/ButtonLoading";
import { useCJoli } from "../../hooks/useCJoli";
import { useModal } from "../../hooks/useModal";
import { useToast } from "../../hooks/useToast";
import useUid from "../../hooks/useUid";
import { useUser } from "../../hooks/useUser";
import { Match } from "../../models";
import * as cjoliService from "../../services/cjoliService";
import * as shareService from "../../services/shareService";

interface ScoreProposalProps {
  match: Match;
  // even when no team gave a score
  isAlwaysShown?: boolean;
}

const ScoreForm = ({
  names,
  onSave,
}: {
  names: string[];
  onSave: (scoreA: number, scoreB: number) => Promise<void>;
}) => {
  const { t } = useTranslation();
  const [scores, setScores] = useState(["", ""]);
  const isValid = scores.every((s) => /^\d+$/.test(s) && Number(s) <= 100);
  return (
    <div className="flex flex-wrap items-end gap-2">
      {names.map((name, i) => (
        <label key={i} className="flex w-24 flex-col gap-1">
          <span className="truncate">{name}</span>
          <input
            type="number"
            inputMode="numeric"
            min="0"
            max="100"
            aria-label={`${t("rank.score", "Score")} ${name}`}
            className="cj-select text-center font-semibold"
            value={scores[i]}
            onChange={(e) =>
              setScores(scores.map((s, j) => (i == j ? e.target.value : s)))
            }
          />
        </label>
      ))}
      <ButtonLoading
        isDisabled={!isValid}
        onClick={() => onSave(Number(scores[0]), Number(scores[1]))}
      >
        {t("proposal.send", "Send the score")}
      </ButtonLoading>
    </div>
  );
};

// the scores given by the teams, for them and for the scoring table
const ScoreProposal = ({ match, isAlwaysShown }: ScoreProposalProps) => {
  const { loadRanking, getTeamInfo } = useCJoli();
  const { canScore, getLinkTeamId } = useUser();
  const { setShow: showBlockShot } = useModal("blockShot");
  const { showToast } = useToast();
  const { t } = useTranslation();
  const uid = useUid();

  const entries = match.scoreEntries ?? [];
  const teamId = getLinkTeamId(match);
  const isShown = canScore
    ? isAlwaysShown || entries.length > 0
    : !!teamId && match.time <= dayjs().format("YYYY-MM-DDTHH:mm:ss");
  if (match.done || match.isEvent || !isShown) {
    return null;
  }

  const names = [match.positionIdA, match.positionIdB].map(
    (positionId) => getTeamInfo(positionId).name ?? "",
  );
  const ownSource = teamId == match.teamIdA ? "TeamA" : "TeamB";
  const isDispute = entries.length == 2;
  const isWaiting =
    !canScore && entries.length == 1 && entries[0].source == ownSource;

  const save = async (scoreA: number, scoreB: number) => {
    if (match.shot && scoreA == scoreB) {
      showBlockShot(true);
      return;
    }
    try {
      loadRanking(
        canScore
          ? await cjoliService.saveMatch(uid, {
              ...match,
              scoreA,
              scoreB,
              forfeitA: false,
              forfeitB: false,
            })
          : await shareService.proposeScore(uid, teamId!, match.id, {
              scoreA,
              scoreB,
            }),
      );
      showToast("success", t("proposal.sent", "Score sent"));
    } catch {
      showToast(
        "danger",
        t("matchSheet.error", "Not saved, check the connection and try again"),
      );
    }
  };

  return (
    <div
      className={`flex flex-col gap-2 rounded-lg border p-2 text-sm ${isDispute ? "border-red-600 bg-red-50" : "border-border bg-surface-secondary"}`}
      data-testid={`proposal-${match.id}`}
    >
      {isDispute && (
        <b className="text-red-700">
          {t("proposal.dispute", "The teams gave different scores")}
        </b>
      )}
      {entries.map(({ source, scoreA, scoreB }) => (
        <div key={source} className="flex items-center justify-between gap-2">
          <span className="min-w-0 break-words">
            {names[source == "TeamA" ? 0 : 1]} :{" "}
            <b className="whitespace-nowrap">
              {scoreA} - {scoreB}
            </b>
          </span>
          {(canScore || source != ownSource) && (
            <ButtonLoading onClick={() => save(scoreA, scoreB)}>
              {t("proposal.confirm", "Confirm")}
            </ButtonLoading>
          )}
        </div>
      ))}
      {match.scoreValidationTime ? (
        <span>
          {t("proposal.auto", {
            time: dayjs(match.scoreValidationTime).format("LT"),
            defaultValue: "Final at {{time}} without another answer",
          })}
        </span>
      ) : (
        (isWaiting || (isDispute && !canScore)) && (
          <span>
            {isDispute
              ? t(
                  "proposal.disputeHelp",
                  "Correct your score, or the scoring table will decide",
                )
              : t(
                  "proposal.waiting",
                  "The other team or the scoring table has to confirm",
                )}
          </span>
        )
      )}
      {/* key: empty again once the score is sent */}
      <ScoreForm
        key={entries.map((e) => e.time).join()}
        names={names}
        onSave={save}
      />
    </div>
  );
};

export default ScoreProposal;
