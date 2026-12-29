import { useSyncExternalStore } from "react";
import type { Tourney } from "../../cjoli.client/src/models";
import { chooseTeam, getMyTeamId, parseTeamIds } from "./myTeams";
import { followTeams } from "./push";
import { readFile, writeFile } from "./storage";

const FILE = "my-teams.json";

// shared by the open screens: the star of one changes the others
let ids: number[] | undefined;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const getIds = () => (ids ??= parseTeamIds(readFile(FILE) ?? ""));

// at each start: the teams chosen before the notifications, or a failure
export const followMyTeams = () => followTeams(getIds());

// the teams followed in all the tourneys
export const useMyTeamIds = () => useSyncExternalStore(subscribe, getIds);

// the team followed in this tourney, kept on the phone
export const useMyTeam = ({ teams }: Tourney) => {
  const myIds = useMyTeamIds();
  const tourneyTeamIds = teams.map((team) => team.id);
  const saveMyTeam = (teamId?: number) => {
    const oldIds = getIds();
    ids = chooseTeam(oldIds, tourneyTeamIds, teamId);
    writeFile(FILE, JSON.stringify(ids));
    listeners.forEach((listener) => listener());
    followTeams(ids, oldIds);
  };
  return { myTeamId: getMyTeamId(myIds, tourneyTeamIds), saveMyTeam };
};
