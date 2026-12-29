/* eslint-disable max-lines */
import { useCallback, useContext, useEffect } from "react";
import { CJoliContext, ModeScoreType } from "../contexts/CJoliContext";
import {
  Gallery,
  Match,
  Phase,
  Rank,
  Ranking,
  Score,
  Squad,
  Team,
  Tourney,
  TypePage,
} from "../models";
import { CJoliActions } from "../contexts/actions";
import { getPlace } from "../pages/rank/places";
import useUid from "./useUid";

// eslint-disable-next-line max-lines-per-function
export const useCJoli = (page?: TypePage) => {
  const ctx = useContext(CJoliContext);
  const uid = useUid();
  if (!ctx) {
    throw new Error("useCJoli has to be used within <CJoliProvider>");
  }

  const { state, dispatch, teamsById, positionsById, squadsById } = ctx;
  const loadTourneys = useCallback(
    (tourneys: Tourney[]) =>
      dispatch({ type: CJoliActions.LOAD_TOURNEYS, payload: tourneys }),
    [dispatch]
  );
  const selectTourney = useCallback(
    (tourney: Tourney) =>
      dispatch({ type: CJoliActions.SELECT_TOURNEY, payload: tourney }),
    [dispatch]
  );

  const loadRanking = useCallback(
    (ranking: Ranking) =>
      dispatch({ type: CJoliActions.LOAD_RANKING, payload: ranking }),
    [dispatch]
  );

  const loadTourney = useCallback(
    (tourney: Tourney) =>
      dispatch({ type: CJoliActions.LOAD_TOURNEY, payload: tourney }),
    [dispatch]
  );

  const loadGallery = useCallback(
    (gallery: Gallery) =>
      dispatch({ type: CJoliActions.LOAD_GALLERY, payload: gallery }),
    [dispatch]
  );

  const loadRankingTeam = useCallback(
    (ranking: Ranking) =>
      dispatch({ type: CJoliActions.LOAD_RANKING_TEAM, payload: ranking }),
    [dispatch]
  );

  const loadTeams = useCallback(
    (teams: Team[]) =>
      dispatch({ type: CJoliActions.LOAD_TEAMS, payload: teams }),
    [dispatch]
  );

  const getSquad = useCallback(
    (squadId: number) => squadsById.get(squadId),
    [squadsById]
  );
  const getTeam = useCallback(
    (teamId: number) => teamsById.get(teamId),
    [teamsById]
  );
  const getPosition = useCallback(
    (positionId: number) => positionsById.get(positionId),
    [positionsById]
  );
  const findTeam = useCallback(
    ({ positionId }: { positionId?: number }) => {
      if (positionId) {
        const position = getPosition(positionId);
        return position && getTeam(position.teamId);
      }
      return undefined;
    },
    [getPosition, getTeam]
  );
  const getTeamName = useCallback(
    (team: Team) => {
      const tourneyName = team.datas?.name;
      if (!tourneyName) return team.name;
      // Cholet tourneys rename the team, the others add a suffix (color, flag)
      return uid?.startsWith("cholet")
        ? tourneyName
        : `${team.name} ${tourneyName}`;
    },
    [uid]
  );
  const getTeamInfo = useCallback(
    (positionId: number, defaultName?: string, useShort = true) => {
      const position = getPosition(positionId);
      if (!position) return { name: defaultName };
      const team = getTeam(position.teamId);
      if (!team) {
        return { name: (defaultName ?? position.name) || "noname" };
      }
      const name =
        position.name && position.short && useShort
          ? `${getTeamName(team)} - ${position.short}`
          : getTeamName(team) || "noname";
      return { name, logo: team?.logo };
    },
    [getPosition, getTeam, getTeamName]
  );

  const getTeamLogo = useCallback(
    (team?: Team) => {
      if (uid == "cholet2026" && team?.datas?.logo) {
        return team.datas.logo;
      }
      return team?.logo;
    },
    [uid]
  );

  const getScoreFromPosition = useCallback(
    (positionId: number, phase: Phase, squad?: Squad) => {
      let scores: Score[];
      if (squad) {
        scores =
          state.ranking?.scores.scoreSquads.find((s) => s.squadId == squad.id)
            ?.scores ?? [];
      } else {
        scores = state.ranking?.scores.scorePhases[phase.id] ?? [];
      }
      return scores.find((s) => s.positionId == positionId);
    },
    [state.ranking]
  );

  const getRankPosition = useCallback(
    (rank: Rank) => {
      const scoreSquad = state.ranking?.scores.scoreSquads.find(
        (s) => s.squadId == rank.squadId
      );
      const score = scoreSquad?.scores[rank.value - 1];
      return score?.positionId;
    },
    [state.ranking]
  );
  const getTeamRank = useCallback(
    (team: Team) => {
      for (const rank of state.ranking?.tourney.ranks || []) {
        const { positionId } = getPlace(rank, state.ranking!);
        if (!positionId) {
          continue;
        }
        const position = getPosition(positionId);
        if (position?.teamId == team.id) {
          return rank;
        }
      }
      return undefined;
    },
    [getPosition, state.ranking]
  );

  const isTeamInPhase = useCallback((teamId: number, phase: Phase) => {
    return phase.squads.some((squad) =>
      squad.positions.some((position) => position.teamId == teamId)
    );
  }, []);
  const isTeamInSquad = useCallback((teamId: number, squad: Squad) => {
    return squad.positions.some((position) => position.teamId == teamId);
  }, []);
  const isTeamInMatch = useCallback(
    (teamId: number, match: Match) => {
      return (
        getPosition(match.positionIdA)?.teamId == teamId ||
        getPosition(match.positionIdB)?.teamId == teamId
      );
    },
    [getPosition]
  );

  const getScoreForTeam = useCallback(
    (mode: ModeScoreType, team: Team) => {
      switch (mode) {
        case "tourney":
          return state.ranking?.scores.scoreTeams[team.id];
        case "season":
          return state.ranking?.scores.scoreTeamsSeason[team.id];
        case "allTime":
          return state.ranking?.scores.scoreTeamsAllTime[team.id];
        default:
          return state.ranking?.scores.scoreTeamsAllTime[team.id];
      }
    },
    [state.ranking?.scores]
  );
  const getScoreAllTeams = useCallback(
    (mode: ModeScoreType) => {
      switch (mode) {
        case "tourney":
          return state.ranking?.scores.scoreTourney;
        case "season":
          return state.ranking?.scores.scoreSeason;
        case "allTime":
          return state.ranking?.scores.scoreAllTime;
        default:
          return state.ranking?.scores.scoreAllTime;
      }
    },
    [state.ranking?.scores]
  );

  const getScoreFromSquad = useCallback(
    (squad: Squad, team: Team) => {
      const scoreSquad = state.ranking?.scores.scoreSquads.find(
        (s) => s.squadId == squad.id
      );
      return scoreSquad?.scores.find((s) => s.teamId == team.id);
    },
    [state]
  );

  const setColor = useCallback(
    (primary: string, secondary: string) =>
      dispatch({
        type: CJoliActions.SET_COLOR,
        payload: { primary, secondary },
      }),
    [dispatch]
  );

  const selectPage = useCallback(
    (page: TypePage) =>
      dispatch({ type: CJoliActions.SELECT_PAGE, payload: page }),
    [dispatch]
  );

  const selectModeScore = useCallback(
    (mode: ModeScoreType) =>
      dispatch({ type: CJoliActions.SELECT_MODESCORE, payload: mode }),
    [dispatch]
  );

  useEffect(() => {
    page && selectPage(page);
  }, [page, selectPage]);

  return {
    ...state,
    loadGallery,
    loadRanking,
    loadRankingTeam,
    loadTourneys,
    loadTourney,
    loadTeams,
    selectTourney,
    getSquad,
    getTeam,
    findTeam,
    getPosition,
    getTeamName,
    getTeamInfo,
    getTeamLogo,
    getRankPosition,
    getTeamRank,
    isTeamInPhase,
    isTeamInSquad,
    isTeamInMatch,
    getScoreForTeam,
    getScoreAllTeams,
    getScoreFromPosition,
    getScoreFromSquad,
    setColor,
    selectPage,
    selectModeScore,
    isCastPage: state.page == "cast" || state.page == "fullcast",
    isXl: state.page == "fullcast",
    classNamesCast:
      state.page == "fullcast"
        ? { title: "text-6xl", table: "text-4xl", padding: "p-3", radar: 24 }
        : { title: undefined, table: undefined, padding: undefined, radar: 12 },
  };
};
