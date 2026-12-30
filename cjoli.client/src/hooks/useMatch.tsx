import { EventPhase, Match } from "../models";
import * as cjoliService from "../services/cjoliService";
import { useCJoli } from "./useCJoli";
import { useModal } from "./useModal";
import { useUser } from "./useUser";
import { getSheetScore } from "../pages/match/matchSheet";

export const useMatch = (uid: string) => {
  const { loadRanking } = useCJoli();
  const { setShow } = useModal("blockShot");
  const { userConfig, isAdmin, isTable, handleSaveUserConfig } = useUser();

  const saveMatch = async (
    match: Match,
    { scoreA, scoreB } = getSheetScore(match),
  ) => {
    const isForfeit = match.forfeitA || match.forfeitB;
    if (match.shot && !isForfeit && scoreA == scoreB) {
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

  const clearMatch = async (match: Match, withSheet = false) => {
    const ranking = !match.isEvent
      ? await cjoliService.clearMatch(uid, match, withSheet)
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

  return { saveMatch, updateMatch, clearMatch, updateEvent };
};
