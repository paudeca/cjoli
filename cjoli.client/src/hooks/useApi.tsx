/* eslint-disable max-lines */
import {
  DefaultError,
  queryOptions,
  UseMutationOptions,
} from "@tanstack/react-query";
import { useCallback } from "react";
import * as cjoliService from "../services/cjoliService";
import * as settingService from "../services/settingService";
import { getLinks } from "../services/shareLinks";
import * as shareService from "../services/shareService";
import { useUser } from "./useUser";
import { useCJoli } from "./useCJoli";
import {
  EventPhase,
  Match,
  Message,
  Phase,
  Position,
  Rank,
  Squad,
  Team,
  Tourney,
  User,
} from "../models";
import { useNavigate } from "react-router-dom";
import { ModeScoreType } from "../contexts/CJoliContext";

export const mutationOptions = <
  TData = unknown,
  TError = DefaultError,
  TVariables = void,
  TContext = unknown,
>(
  options: UseMutationOptions<TData, TError, TVariables, TContext>
): UseMutationOptions<TData, TError, TVariables, TContext> => {
  return options;
};

const useApiGet = () => {
  const { loadTourneys, loadRanking, loadGallery, loadRankingTeam } =
    useCJoli();
  const { loadUser, loadShareRights, userConfig } = useUser();

  const getUser = useCallback(
    () =>
      queryOptions({
        queryKey: ["getUser"],
        queryFn: async () => {
          const user = await cjoliService.getUser();
          loadUser(user);
          return user;
        },
      }),
    [loadUser]
  );

  const getShareRights = useCallback(
    (uid: string) =>
      queryOptions({
        queryKey: ["getShareRights", uid],
        queryFn: async () => {
          const rights = await shareService.getShareRights(uid);
          loadShareRights(rights);
          return rights;
        },
        enabled: !!uid && !!getLinks(),
      }),
    [loadShareRights]
  );

  const listUsers = useCallback(
    () =>
      queryOptions({
        queryKey: ["listUsers"],
        queryFn: async () => {
          const users = await cjoliService.listUsers();
          return users;
        },
      }),
    []
  );

  const getTourneys = useCallback(
    ({ enabled }: { enabled?: boolean }) =>
      queryOptions({
        queryKey: ["getTourneys"],
        queryFn: async () => {
          const teamId = userConfig.filteredTeamId
            ? userConfig.filteredTeamId
            : 0;
          const tourneys = await cjoliService.getTourneys(teamId);
          loadTourneys(tourneys);
          return tourneys;
        },
        enabled,
      }),
    [loadTourneys, userConfig.filteredTeamId]
  );

  const getTeams = useCallback(
    () =>
      queryOptions({
        queryKey: ["getTeams"],
        queryFn: async () => settingService.getTeams(),
        initialData: [],
        retry: 0,
      }),
    []
  );

  const getRankingTeam = useCallback(
    (teamId: number, modeScore: ModeScoreType, enabled = true) =>
      queryOptions({
        queryKey: ["getTeam", teamId, modeScore],
        queryFn: async () => {
          const ranking = await cjoliService.getTeam(teamId, modeScore);
          loadRankingTeam(ranking);
          return ranking;
        },
        enabled,
      }),
    []
  );

  const getRanking = useCallback(
    (uid: string, enabled = true) =>
      queryOptions({
        queryKey: ["getRanking", uid],
        queryFn: async () => {
          const ranking = await cjoliService.getRanking(uid);
          loadRanking(ranking);
          return ranking;
        },
        enabled,
      }),
    [loadRanking]
  );

  const getGallery = useCallback(
    // eslint-disable-next-line max-params
    (uid: string, page: number, waiting: boolean, random: boolean) =>
      queryOptions({
        queryKey: ["getGallery", uid, page, waiting, random],
        queryFn: async () => {
          const gallery = await cjoliService.getGallery(
            uid,
            page,
            waiting,
            random
          );
          loadGallery(gallery);
          return gallery;
        },
      }),
    []
  );
  return {
    getUser,
    getShareRights,
    listUsers,
    getTourneys,
    getRankingTeam,
    getTeams,
    getRanking,
    getGallery,
  };
};

const useApiPost = () => {
  const { loadTourney } = useCJoli();

  const saveTourney = useCallback(
    ({ onSuccess }: { onSuccess?: () => void }) =>
      mutationOptions({
        mutationKey: ["saveTourney"],
        mutationFn: async (tourney: Tourney) => {
          const t = await settingService.importTourney(tourney);
          loadTourney(t);
          return t;
        },
        onSuccess,
      }),
    [loadTourney]
  );
  const synchroTourney = useCallback(
    (uid: string) =>
      mutationOptions({
        mutationKey: ["synchroTourney"],
        mutationFn: async () => {
          const t = await settingService.synchroTourney(uid);
          loadTourney(t);
          return t;
        },
      }),
    [loadTourney]
  );

  const saveUserAdminConfig = useCallback(
    ({ onSuccess }: { onSuccess: () => void }) =>
      mutationOptions({
        mutationKey: ["saveUserAdminConfig"],
        mutationFn: async ({
          user,
          admins,
        }: {
          user: User;
          admins: number[];
        }) => {
          await settingService.saveUserAdminConfig(user, admins);
        },
        onSuccess,
      }),
    []
  );
  const updateMessage = useCallback(
    ({ uid, onSuccess }: { uid: string; onSuccess: () => void }) =>
      mutationOptions({
        mutationKey: ["updateMessage", uid],
        mutationFn: async (message: Message) => {
          await settingService.updateMessage({ uid, message });
        },
        onSuccess,
      }),
    []
  );
  const deleteMessage = useCallback(
    ({ uid, onSuccess }: { uid: string; onSuccess: () => void }) =>
      mutationOptions({
        mutationKey: ["deleteMessage", uid],
        mutationFn: async (message: Message) => {
          await settingService.deleteMessage({ uid, message });
        },
        onSuccess,
      }),
    []
  );
  const replaceTeam = useCallback(
    (uid: string) =>
      mutationOptions({
        mutationKey: ["replaceTeam"],
        mutationFn: async ({
          team,
          newTeam,
        }: {
          team: Team;
          newTeam: Team;
        }) => {
          const tourney = await settingService.replaceTeam({
            uid,
            teamId: team.id,
            newTeamId: newTeam.id,
          });
          loadTourney(tourney);
          return true;
        },
      }),
    [loadTourney]
  );

  return {
    saveTourney,
    saveUserAdminConfig,
    updateMessage,
    deleteMessage,
    synchroTourney,
    replaceTeam,
  };
};

const useApiDelete = () => {
  const { loadTourney } = useCJoli();
  const navigate = useNavigate();

  const removeTourney = useCallback(
    (uid: string) =>
      mutationOptions({
        mutationKey: ["removeTourney"],
        mutationFn: async () => {
          await settingService.removeTourney({ uid });
          navigate("/");
          return true;
        },
      }),
    [navigate]
  );

  const removeTeam = useCallback(
    (uid: string) =>
      mutationOptions({
        mutationKey: ["removeTeam"],
        mutationFn: async (team: Team) => {
          const tourney = await settingService.removeTeam({
            uid,
            teamId: team.id,
          });
          loadTourney(tourney);
          return true;
        },
      }),
    [loadTourney]
  );

  const removePhase = useCallback(
    (uid: string) =>
      mutationOptions({
        mutationKey: ["removePhase"],
        mutationFn: async (phase: Phase) => {
          const tourney = await settingService.removePhase({
            uid,
            phaseId: phase.id,
          });
          loadTourney(tourney);
          return true;
        },
      }),
    [loadTourney]
  );

  const removeSquad = useCallback(
    (uid: string) =>
      mutationOptions({
        mutationKey: ["removeSquad", uid],
        mutationFn: async ({
          squad,
          phase,
        }: {
          squad: Squad;
          phase: Phase;
        }) => {
          const tourney = await settingService.removeSquad({
            uid,
            phaseId: phase.id,
            squadId: squad.id,
          });
          loadTourney(tourney);
          return true;
        },
      }),
    [loadTourney]
  );

  const removePosition = useCallback(
    (uid: string) =>
      mutationOptions({
        mutationKey: ["removePosition"],
        mutationFn: async ({
          position,
          phase,
          squad,
        }: {
          position: Position;
          phase: Phase;
          squad: Squad;
        }) => {
          const tourney = await settingService.removePosition({
            uid,
            phaseId: phase.id,
            squadId: squad.id,
            positionId: position.id,
          });
          loadTourney(tourney);
          return true;
        },
      }),
    [loadTourney]
  );

  const removeMatch = useCallback(
    (uid: string) =>
      mutationOptions({
        mutationKey: ["removeMatch"],
        mutationFn: async ({
          match,
          squad,
          phase,
        }: {
          match: Match;
          squad: Squad;
          phase: Phase;
        }) => {
          const tourney = await settingService.removeMatch({
            uid,
            phaseId: phase.id,
            squadId: squad.id,
            matchId: match.id,
          });
          loadTourney(tourney);
          return true;
        },
      }),
    [loadTourney]
  );

  const removeRank = useCallback(
    (uid: string) =>
      mutationOptions({
        mutationKey: ["removeRank"],
        mutationFn: async (rank: Rank) => {
          const tourney = await settingService.removeRank({
            uid,
            rankId: rank.id,
          });
          loadTourney(tourney);
          return true;
        },
      }),
    [loadTourney]
  );

  const removeUser = useCallback(
    () =>
      mutationOptions({
        mutationKey: ["removeUser"],
        mutationFn: async (user: User) => {
          await settingService.removeUser({
            userId: user.id,
          });
          return true;
        },
      }),
    []
  );

  const removeEvent = useCallback(
    (uid: string) =>
      mutationOptions({
        mutationKey: ["removeEvent", uid],
        mutationFn: async ({
          event,
          phase,
        }: {
          event: EventPhase;
          phase: Phase;
        }) => {
          const tourney = await settingService.removeEvent({
            uid,
            phaseId: phase.id,
            eventId: event.id,
          });
          loadTourney(tourney);
          return true;
        },
      }),
    [loadTourney]
  );

  return {
    removeTourney,
    removeTeam,
    removePhase,
    removeSquad,
    removePosition,
    removeMatch,
    removeRank,
    removeUser,
    removeEvent,
  };
};

export const useApi = () => {
  const get = useApiGet();
  const post = useApiPost();
  const del = useApiDelete();

  return {
    ...get,
    ...post,
    ...del,
  };
};
