import { useSyncExternalStore } from "react";
import type { TriedScore, Tries } from "./simulation";

// by tourney. Never kept on the phone: the simulation stops with the app
let state: Record<string, Tries | undefined> = {};
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const save = (uid: string, tries?: Tries) => {
  state = { ...state, [uid]: tries };
  listeners.forEach((listener) => listener());
};

// invented results in place of the matches to play
export const useSimulation = (uid: string) => {
  const tries = useSyncExternalStore(subscribe, () => state[uid]);
  return {
    isOn: !!tries,
    tries,
    count: Object.keys(tries ?? {}).length,
    start: () => save(uid, {}),
    stop: () => save(uid),
    // without a score: back to the one of the robot
    tryScore: (matchId: number, score?: TriedScore) => {
      const { [matchId]: _, ...others } = state[uid] ?? {};
      save(uid, score ? { ...others, [matchId]: score } : others);
    },
  };
};
