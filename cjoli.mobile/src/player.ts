import { queryOptions } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";
import type { Tourney, User, UserConfig } from "../../cjoli.client/src/models";
import type {
  Forecast,
  MatchForecast,
} from "../../cjoli.client/src/models/Forecast";
import { URL } from "./api";
import { cancelReminders } from "./push";
import { readFile, writeFile } from "./storage";

const FILE = "player.json";

// the player of the forecasts, the same as on the website
export interface Player {
  id: number;
  login: string;
  token: string;
  // empty for an account with a password
  code: string;
}

const parsePlayer = (text?: string): Player | undefined => {
  try {
    const player = JSON.parse(text ?? "");
    return player?.token ? player : undefined;
  } catch {
    return undefined;
  }
};

let player: Player | undefined;
let isRead = false;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const getPlayer = () => {
  if (!isRead) player = parsePlayer(readFile(FILE));
  isRead = true;
  return player;
};
const savePlayer = (value?: Player) => {
  player = value;
  isRead = true;
  writeFile(FILE, JSON.stringify(value ?? {}));
  listeners.forEach((listener) => listener());
};

export const usePlayer = () => useSyncExternalStore(subscribe, getPlayer);

export const disconnect = () => {
  savePlayer();
  cancelReminders();
};

export class HttpError extends Error {
  status: number;
  constructor(status: number) {
    super(`HTTP ${status}`);
    this.status = status;
  }
}

export const call = async (
  path: string,
  body?: unknown,
  token = getPlayer()?.token,
  method = body ? "POST" : "GET",
) => {
  const response = await fetch(`${URL}/${path}`, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(20000),
  });
  // the connection is over: the form is displayed again
  if (response.status == 401 && token) disconnect();
  if (!response.ok) throw new HttpError(response.status);
  return response.text();
};
export const getPath = (uid: string) => `cjoli/${encodeURIComponent(uid)}`;

export const connect = async (login: string, password: string) => {
  const token: string = JSON.parse(
    await call("user/login", { login: login.trim(), password }, ""),
  );
  const user: User = JSON.parse(await call("user", undefined, token));
  // plain text
  const code = await call("user/code", undefined, token);
  savePlayer({ id: user.id, login: user.login, token, code });
};

// an account without any right
export const createAccount = async (login: string, password: string) => {
  await call("user/register", { login: login.trim(), password }, "");
  await connect(login, password);
};

export const changePassword = async (
  currentPassword: string,
  password: string,
) => {
  await call("user/update", { currentPassword, password });
};

// its rights and its choices in each tourney
export const userQuery = (playerId?: number) =>
  queryOptions({
    queryKey: ["user", playerId],
    queryFn: async (): Promise<User> => JSON.parse(await call("user")),
    enabled: !!playerId,
  });

// the team chosen by the player in this tourney
export const configQuery = ({ id }: Tourney, player: Player) =>
  queryOptions({
    ...userQuery(player.id),
    select: (user) => user.configs?.find((c) => c.tourneyId == id),
  });

export const saveConfig = async (uid: string, config: Partial<UserConfig>) => {
  await call(`${getPath(uid)}/saveUserConfig`, config);
};

// config: the current one, its other choices are kept
export const saveTeam = async (
  uid: string,
  tourneyId: number,
  favoriteTeamId: number,
  config?: UserConfig,
) => {
  await saveConfig(uid, {
    useCustomEstimate: false,
    ...config,
    tourneyId,
    favoriteTeamId,
  });
};

export const createPlayer = async (login: string) => {
  const { password }: User = JSON.parse(
    await call("user/player", { login }, ""),
  );
  await connect(login, password);
};

export const getForecasts = async (uid: string): Promise<Forecast[]> =>
  JSON.parse(await call(`${getPath(uid)}/forecasts`));

export const saveForecast = async (uid: string, forecast: Forecast) => {
  await call(`${getPath(uid)}/forecast`, forecast);
};

export const removeForecast = async (uid: string, matchId: number) => {
  await call(
    `${getPath(uid)}/forecast/${matchId}`,
    undefined,
    undefined,
    "DELETE",
  );
};

export const getMatchForecasts = async (
  uid: string,
  matchId: number,
): Promise<MatchForecast[]> =>
  JSON.parse(await call(`${getPath(uid)}/match/${matchId}/forecasts`));
