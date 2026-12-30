import axios from "axios";
import dayjs from "dayjs";
import { useTranslation } from "react-i18next";
import { useCJoli } from "../../hooks/useCJoli";
import { useMatch } from "../../hooks/useMatch";
import { useToast } from "../../hooks/useToast";
import useUid from "../../hooks/useUid";
import { useUser } from "../../hooks/useUser";
import { Match } from "../../models";
import * as shareService from "../../services/shareService";

// says why a score or a forecast is not saved
export const useSaveError = () => {
  const { showToast } = useToast();
  const { t } = useTranslation();
  return (error: unknown) =>
    showToast(
      "danger",
      axios.isAxiosError(error) && error.response?.status == 409
        ? t("forecast.closed", "Too late: the match has already started")
        : t(
            "matchSheet.error",
            "Not saved, check the connection and try again",
          ),
    );
};

type Result = Pick<Match, "scoreA" | "scoreB"> & Partial<Match>;

// the final score, the score proposed by a team with its link, or a forecast
export const useSaveScore = (match: Match) => {
  const uid = useUid();
  const { loadRanking } = useCJoli();
  const { canScore, getLinkTeamId } = useUser();
  const { saveMatch, updateMatch } = useMatch(uid);
  const { showToast } = useToast();
  const showError = useSaveError();
  const { t } = useTranslation();

  const teamId = canScore ? undefined : getLinkTeamId(match);
  const isProposal =
    !!teamId && match.time <= dayjs().format("YYYY-MM-DDTHH:mm:ss");

  const save = async (result: Result) => {
    try {
      if (isProposal) {
        const { scoreA, scoreB } = result;
        loadRanking(
          await shareService.proposeScore(uid, teamId, match.id, {
            scoreA,
            scoreB,
          }),
        );
        showToast("success", t("proposal.sent", "Score sent"));
        return true;
      }
      const saved = { ...match, forfeitA: false, forfeitB: false, ...result };
      if (
        saved.penaltyA != match.penaltyA ||
        saved.penaltyB != match.penaltyB
      ) {
        await updateMatch(saved);
      }
      await saveMatch(saved, result);
      return true;
    } catch (error) {
      showError(error);
      return false;
    }
  };

  // the side of the team which has the link
  const ownSource = !teamId
    ? undefined
    : teamId == match.teamIdA
      ? "TeamA"
      : "TeamB";
  return { save, ownSource, isForecast: !canScore && !isProposal };
};
