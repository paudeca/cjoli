import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import type { Match, MatchEvent, Tourney } from "../../cjoli.client/src/models";
import { rankingQuery } from "./api";
import { t } from "./i18n";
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

const MESSAGES: Record<number, string> = {
  401: t("signInToScore"),
  403: t("noRights"),
};

export type Penalties = Pick<Match, "penaltyA" | "penaltyB">;

// each change of a match, then the ranking which follows from it
export const useScoring = (uid: string, match: Match) => {
  const client = useQueryClient();
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<string>();
  const path = `${getPath(uid)}/match/${match.id}`;

  const run = async (action: () => Promise<unknown>) => {
    setIsRunning(true);
    setError(undefined);
    try {
      await action();
      return true;
    } catch (e) {
      setError(
        (e instanceof HttpError && MESSAGES[e.status]) || t("notSavedRetry"),
      );
      return false;
    } finally {
      // also after a failure: the answer can be lost once the change is saved
      await client.invalidateQueries({ queryKey: rankingQuery(uid).queryKey });
      setIsRunning(false);
    }
  };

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
    reopen: () => run(() => call(`${getPath(uid)}/clearMatch`, match)),
    saveEvent: (event: Omit<MatchEvent, "id"> & { id?: number }) =>
      run(() => call(`${path}/saveEvent`, { id: 0, ...event })),
    // a body, else it is a GET
    removeEvent: (id: number) =>
      run(() => call(`${path}/removeEvent/${id}`, {})),
  };
};
