import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import type {
  EventPhase,
  Match,
  MatchEvent,
  Player,
  TeamPlayer,
  Tourney,
} from "../../cjoli.client/src/models";
import { playerHistoryQuery, rankingQuery } from "./api";
import { t } from "./i18n";
import type { Move } from "./MoveMatch";
import { call, getPath, HttpError, usePlayer, userQuery } from "./player";
import { getRights, type getResult } from "./scoring";
import { useSimulation } from "./useSimulation";

export const useRights = ({ id, uid }: Tourney) => {
  const { data: user } = useQuery(userQuery(usePlayer()?.id));
  const { isOn } = useSimulation(uid);
  const rights = getRights(user, id);
  // an invented score must not be saved as a real one
  return { ...rights, canScore: rights.canScore && !isOn };
};

const getMessages = (): Record<number, string> => ({
  401: t("signInToScore"),
  403: t("noRights"),
});

export type Penalties = Pick<Match, "penaltyA" | "penaltyB">;

// each change, then the ranking which follows from it
const useSaving = (uid: string) => {
  const client = useQueryClient();
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<string>();

  const run = async (
    action: () => Promise<unknown>,
    messages: Record<number, string> = {},
  ) => {
    setIsRunning(true);
    setError(undefined);
    try {
      await action();
      return true;
    } catch (e) {
      setError(
        (e instanceof HttpError &&
          { ...getMessages(), ...messages }[e.status]) ||
          t("notSavedRetry"),
      );
      return false;
    } finally {
      // also after a failure: the answer can be lost once the change is saved
      await client.invalidateQueries({ queryKey: rankingQuery(uid).queryKey });
      setIsRunning(false);
    }
  };

  return { isRunning, error, run };
};

// of all the teams. Not kept on the phone, only sent to an admin
export const playersQuery = (uid: string) =>
  queryOptions({
    queryKey: [uid, "players"],
    queryFn: async (): Promise<Player[]> =>
      JSON.parse(await call(`${getPath(uid)}/players`)),
  });

// the permanent players of a team
export const useRosterSaving = (uid: string, teamId: number) => {
  const client = useQueryClient();
  const { isRunning, error, run } = useSaving(uid);
  const path = `${getPath(uid)}/team/${teamId}`;
  const runRoster = async (action: () => Promise<unknown>) => {
    // the server has no other answer for a number already used
    const isSaved = await run(action, { 500: t("numberTaken") });
    for (const { queryKey } of [
      playerHistoryQuery(uid, teamId),
      playersQuery(uid),
    ]) {
      client.invalidateQueries({ queryKey });
    }
    return isSaved;
  };
  return {
    isRunning,
    error,
    // one after the other: the server checks each number with the previous ones
    save: (players: TeamPlayer[]) =>
      runRoster(async () => {
        for (const player of players) await call(`${path}/savePlayer`, player);
      }),
    // a body, else it is a GET
    remove: (id: number) =>
      runRoster(() => call(`${path}/removePlayer/${id}`, {})),
  };
};

// of a friendly match or a contest
export const useEventScoring = (uid: string, event: EventPhase) => {
  const { isRunning, error, run } = useSaving(uid);
  return {
    isRunning,
    error,
    save: (datas: object) =>
      run(() =>
        call(`${getPath(uid)}/updateEvent`, {
          ...event,
          datas: JSON.stringify(datas),
        }),
      ),
  };
};

export const useScoring = (uid: string, match: Match) => {
  const { isRunning, error, run } = useSaving(uid);
  const path = `${getPath(uid)}/match/${match.id}`;
  return {
    isRunning,
    error,
    run,
    saveScore: (result: ReturnType<typeof getResult>, penalties?: Penalties) =>
      run(async () => {
        const saved = { ...match, ...penalties, ...result };
        if (penalties) await call(`${getPath(uid)}/updateMatch`, saved);
        await call(`${getPath(uid)}/saveMatch`, saved);
      }),
    move: (move: Move) => run(() => call(`${path}/move`, move)),
    reopen: () => run(() => call(`${getPath(uid)}/clearMatch`, match)),
    clear: () =>
      run(() => call(`${getPath(uid)}/clearMatch?withSheet=true`, match)),
    saveEvent: (event: Omit<MatchEvent, "id"> & { id?: number }) =>
      run(() => call(`${path}/saveEvent`, { id: 0, ...event })),
    // a body, else it is a GET
    removeEvent: (id: number) =>
      run(() => call(`${path}/removeEvent/${id}`, {})),
  };
};
