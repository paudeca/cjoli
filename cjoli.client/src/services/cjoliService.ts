/* eslint-disable max-lines */
import axios from "axios";
import {
  Ranking,
  User,
  Match,
  MatchEvent,
  Player,
  PlayerHistory,
  TeamPlayer,
  Team,
  Tourney,
  TourneyResult,
  UserConfig,
  Position,
  Gallery,
  EventPhase,
} from "../models";
import { getTries, Tries } from "./triedScores";
import { getLinks, openLink } from "./shareLinks";
import { ModeScoreType } from "../contexts/CJoliContext";

const url = import.meta.env.VITE_API_URL;

export const setHeader = () => {
  const token = localStorage.getItem("CJOLI_AUTH_TOKEN");
  axios.defaults.headers.common = {
    Authorization: `Bearer ${token}`,
    "CJoli-UseEstimate": sessionStorage.getItem("useEstimate"),
    "CJoli-Links": getLinks(),
  };
};
openLink();
setHeader();
// the link pasted in a page already open does not load it again
window.addEventListener("hashchange", () => {
  openLink() && window.location.reload();
});

export const getTourneys = async (teamId: number) => {
  const { data } = await axios.get<Tourney[]>(
    `${url}/cjoli/tourneys${teamId > 0 ? `/${teamId}` : ""}`,
  );
  return data;
};

export const getTourneyResult = async (uid: string, teamId: number) => {
  const { data } = await axios.get<TourneyResult>(
    `${url}/cjoli/${uid}/team/${teamId}/result`,
  );
  return data;
};

// even during a simulation
export const getRealRanking = async (uid: string) => {
  setHeader();
  const { data } = await axios.get<Ranking>(`${url}/cjoli/${uid}/ranking`, {
    headers: { "CJoli-UseEstimate": "false" },
  });
  return data;
};

// invented results in place of the matches to play. Nothing is saved
export const simulate = async (uid: string, tries: Tries) => {
  setHeader();
  const { data } = await axios.post<Ranking>(
    `${url}/cjoli/${uid}/simulation`,
    Object.entries(tries).map(([matchId, score]) => ({
      matchId: Number(matchId),
      ...score,
    })),
  );
  return data;
};

export const getRanking = async (uid: string) => {
  const tries = getTries(uid);
  if (
    sessionStorage.getItem("useEstimate") == "true" &&
    Object.keys(tries).length
  ) {
    return simulate(uid, tries);
  }
  setHeader();
  const { data } = await axios.get<Ranking>(`${url}/cjoli/${uid}/ranking`);
  return data;
};

export const getUser = async () => {
  const { data } = await axios.get<User>(`${url}/user`);
  return data;
};

export const getTeam = async (teamId: number, modeScore: ModeScoreType) => {
  setHeader();
  let params = "";
  if (typeof modeScore == "object") {
    params = [
      ...(modeScore.categories?.map((c) => `categories=${c}`) || []),
      ...(modeScore.seasons?.map((s) => `seasons=${s}`) || []),
    ].join("&");
  }
  const { data } = await axios.get<Ranking>(
    `${url}/cjoli/team/${teamId}?${params}`,
  );
  return data;
};

export const listUsers = async () => {
  const { data } = await axios.get<User[]>(`${url}/user/list`);
  return data;
};

export const login = async (user: User) => {
  return await axios
    .post<string>(`${url}/user/login`, user)
    .then(({ data }) => {
      localStorage.setItem("CJOLI_AUTH_TOKEN", data);
      setHeader();
      return true;
    })
    .catch((error) => {
      console.log("Unable to login", error);
      return false;
    });
};

export const register = async (user: User) => {
  return await axios
    .post<User>(`${url}/user/register`, user)
    .then(async () => {
      await login(user);
      return true;
    })
    .catch((error) => {
      console.log("Unable to register", error);
      return false;
    });
};

export const update = async (user: User) => {
  return await axios
    .post<boolean>(`${url}/user/update`, user)
    .then(async ({ data }) => {
      return data;
    })
    .catch((error) => {
      console.log("Unable to update", error);
      return false;
    });
};

export const updatePosition = async (uid: string, position: Position) => {
  const { data } = await axios.post<Ranking>(
    `${url}/cjoli/${uid}/updatePosition`,
    position,
  );
  return data;
};

export const updateTeam = async (uid: string, team: Team) => {
  return await axios
    .post<Ranking>(`${url}/cjoli/${uid}/updateTeam`, team)
    .then(async ({ data }) => {
      return data;
    })
    .catch((error) => {
      console.log("Unable to update", error);
      return undefined;
    });
};

export const getPlayers = async (uid: string) => {
  const { data } = await axios.get<Player[]>(`${url}/cjoli/${uid}/players`);
  return data;
};

export const getPlayerHistory = async (uid: string, teamId: number) => {
  const { data } = await axios.get<PlayerHistory[]>(
    `${url}/cjoli/${uid}/team/${teamId}/playerHistory`,
  );
  return data;
};

export const saveTeamPlayer = async (
  uid: string,
  teamId: number,
  player: TeamPlayer,
) => {
  const { data } = await axios.post<Ranking>(
    `${url}/cjoli/${uid}/team/${teamId}/savePlayer`,
    player,
  );
  return data;
};

export const removeTeamPlayer = async (
  uid: string,
  teamId: number,
  id: number,
) => {
  const { data } = await axios.post<Ranking>(
    `${url}/cjoli/${uid}/team/${teamId}/removePlayer/${id}`,
  );
  return data;
};

export const getTeams = async () => {
  const { data } = await axios.get<Team[]>(`${url}/cjoli/teams`);
  return data;
};

export const logout = () => {
  localStorage.removeItem("CJOLI_AUTH_TOKEN");
  setHeader();
};

export const saveMatch = async (uid: string, match: Match) => {
  const { data } = await axios.post(`${url}/cjoli/${uid}/saveMatch`, match);
  return data;
};

export const updateMatch = async (uid: string, match: Match) => {
  const { data } = await axios.post(`${url}/cjoli/${uid}/updateMatch`, match);
  return data;
};

export const saveMatchEvent = async (
  uid: string,
  matchId: number,
  event: MatchEvent,
) => {
  const { data } = await axios.post<Ranking>(
    `${url}/cjoli/${uid}/match/${matchId}/saveEvent`,
    event,
  );
  return data;
};

export const removeMatchEvent = async (
  uid: string,
  matchId: number,
  eventId: number,
) => {
  const { data } = await axios.post<Ranking>(
    `${url}/cjoli/${uid}/match/${matchId}/removeEvent/${eventId}`,
  );
  return data;
};

// withSheet: also removes the events of its sheet
export const clearMatch = async (
  uid: string,
  match: Match,
  withSheet = false,
) => {
  const { data } = await axios.post(`${url}/cjoli/${uid}/clearMatch`, match, {
    params: { withSheet },
  });
  return data;
};

export const updateEvent = async (
  uid: string,
  event: EventPhase,
  params: object,
) => {
  const { data } = await axios.post(`${url}/cjoli/${uid}/updateEvent`, {
    ...event,
    datas: JSON.stringify(params),
  });
  return data;
};

export const clearSimulations = async (uid: string, ids: number[]) => {
  const { data } = await axios.post(
    `${url}/cjoli/${uid}/clearSimulations`,
    ids,
  );
  return data;
};

export const updateEstimate = async (uid: string) => {
  const { data } = await axios.get<Ranking>(
    `${url}/cjoli/${uid}/updateEstimate`,
  );
  return data;
};

export const saveUserConfig = async (uid: string, userConfig: UserConfig) => {
  setHeader();
  const { data } = await axios.post<Ranking>(
    `${url}/cjoli/${uid}/saveUserConfig`,
    userConfig,
  );
  return data;
};

export const prompt = async (uid: string, lang: string) => {
  const { data } = await axios.get(`${url}/cjoli/${uid}/prompt?lang=${lang}`);
  return data;
};

export const reportPhoto = async (uid: string, id: number) => {
  await axios.post<void>(`${url}/cjoli/${uid}/gallery/${id}/report`);
};

export const getGallery = async (
  uid: string,
  page: number,
  waiting: boolean,
  random: boolean,
  // eslint-disable-next-line max-params
) => {
  const { data } = await axios.get<Gallery>(
    `${url}/cjoli/${uid}/gallery/${page}${waiting ? "?waiting=true" : ""}${random ? "?random=true" : ""}`,
  );
  return data;
};
