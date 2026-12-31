import { useSyncExternalStore } from "react";
import type { Tourney } from "../../cjoli.client/src/models";
import {
  chooseTeam,
  getMyTeamId,
  parseAlerts,
  parseTeamIds,
  type Alerts,
} from "./myTeams";
import { followTeams } from "./push";
import { readFile, writeFile } from "./storage";

const FILE = "my-teams.json";
const ALERTS_FILE = "alerts.json";

// shared by the open screens: the star of one changes the others
let ids: number[] | undefined;
let alerts: Alerts | undefined;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const getIds = () => (ids ??= parseTeamIds(readFile(FILE) ?? ""));
const getAlerts = () => (alerts ??= parseAlerts(readFile(ALERTS_FILE) ?? ""));

// at each start: the teams chosen before the notifications, or a failure
export const followMyTeams = () => followTeams(getIds(), getAlerts());

// the same for all the followed teams
export const useAlerts = () => useSyncExternalStore(subscribe, getAlerts);

export const saveAlerts = (value: Alerts) => {
  alerts = value;
  writeFile(ALERTS_FILE, JSON.stringify(value));
  listeners.forEach((listener) => listener());
  followMyTeams();
};

// the teams followed in all the tourneys
export const useMyTeamIds = () => useSyncExternalStore(subscribe, getIds);

// the team followed in this tourney, kept on the phone
export const useMyTeam = ({ teams }: Tourney) => {
  const myIds = useMyTeamIds();
  const tourneyTeamIds = teams.map((team) => team.id);
  const saveMyTeam = (teamId?: number) => {
    ids = chooseTeam(getIds(), tourneyTeamIds, teamId);
    writeFile(FILE, JSON.stringify(ids));
    listeners.forEach((listener) => listener());
    followMyTeams();
  };
  return { myTeamId: getMyTeamId(myIds, tourneyTeamIds), saveMyTeam };
};
