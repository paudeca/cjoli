import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { EventPhase, Match } from "../models";
import * as cjoliService from "../services/cjoliService";
import { useCJoli } from "./useCJoli";
import { useModal } from "./useModal";
import { useToast } from "./useToast";
import { useUser } from "./useUser";
import { getSheetScore, isLiveMatch } from "../pages/match/matchSheet";

export const useMatch = (uid: string) => {
  const { loadRanking } = useCJoli();
  const { showToast } = useToast();
  const { t } = useTranslation();

  const { register, getValues } =
    useForm<Record<string, { scoreA: number | ""; scoreB: number | "" }>>();
  const { setShow } = useModal("blockShot");
  const { userConfig, isAdmin, isTable, handleSaveUserConfig } = useUser();

  const saveMatch = async (match: Match) => {
    const sheet = getSheetScore(match);
    // no field on the match sheet page
    let { scoreA, scoreB } = getValues(`m${match.id}`) ?? sheet;
    if (isLiveMatch(match)) {
      if (scoreA === "") scoreA = sheet.scoreA;
      if (scoreB === "") scoreB = sheet.scoreB;
    }

    if (match.forfeitA || match.forfeitB) {
      scoreA = 0;
      scoreB = 0;
    }
    if (scoreA === "" || scoreB === "") {
      showToast("danger", t("match.missingScore", "Fill in both scores"));
      return;
    }
    if (match.shot && scoreA == scoreB) {
      setShow(true);
      return;
    }
    const ranking = !match.isEvent
      ? await cjoliService.saveMatch(uid, {
          ...match,
          scoreA,
          scoreB,
        })
      : await cjoliService.updateEvent(uid, match.event!, {
          scoreA,
          scoreB,
          done: true,
        });
    loadRanking(ranking);
    if (!isAdmin && !isTable) {
      handleSaveUserConfig({ ...userConfig, useCustomEstimate: true });
    }
  };

  const updateMatch = async (match: Match) => {
    if (!match.isEvent) {
      const ranking = await cjoliService.updateMatch(uid, match);
      loadRanking(ranking);
    }
  };

  const clearMatch = async (match: Match) => {
    const ranking = !match.isEvent
      ? await cjoliService.clearMatch(uid, match)
      : await cjoliService.updateEvent(uid, match.event!, {
          scoreA: 0,
          scoreB: 0,
          done: false,
        });
    loadRanking(ranking);
  };

  const updateEvent = async (event: EventPhase, params: object) => {
    const ranking = await cjoliService.updateEvent(uid, event, params);
    loadRanking(ranking);
  };

  return { saveMatch, updateMatch, clearMatch, register, updateEvent };
};
