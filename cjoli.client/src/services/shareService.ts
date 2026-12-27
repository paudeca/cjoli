import axios from "axios";
import { Ranking, ShareLink, ShareRights } from "../models";
import "./cjoliService"; // sets the headers

const url = import.meta.env.VITE_API_URL;

export const proposeScore = async (
  uid: string,
  teamId: number,
  matchId: number,
  score: { scoreA: number; scoreB: number },
  // eslint-disable-next-line max-params
) => {
  const { data } = await axios.post<Ranking>(
    `${url}/cjoli/${uid}/team/${teamId}/match/${matchId}/proposeScore`,
    score,
  );
  return data;
};

export const getShareRights = async (uid: string) => {
  const { data } = await axios.get<Omit<ShareRights, "uid">>(
    `${url}/cjoli/${uid}/shareRights`,
  );
  return { uid, ...data };
};

export const getShareLinks = async (uid: string) => {
  const { data } = await axios.get<ShareLink[]>(`${url}/cjoli/${uid}/links`);
  return data;
};

export const createShareLink = async (uid: string, teamId?: number) => {
  const { data } = await axios.post<ShareLink[]>(
    `${url}/cjoli/${uid}/links${teamId ? `?teamId=${teamId}` : ""}`,
  );
  return data;
};

export const removeShareLink = async (uid: string, id: number) => {
  const { data } = await axios.delete<ShareLink[]>(
    `${url}/cjoli/${uid}/links/${id}`,
  );
  return data;
};
