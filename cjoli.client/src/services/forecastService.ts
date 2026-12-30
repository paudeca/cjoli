import axios from "axios";
import { User } from "../models";
import { Forecast, MatchForecast } from "../models/Forecast";

const url = import.meta.env.VITE_API_URL;

export const getForecasts = async (uid: string) => {
  const { data } = await axios.get<Forecast[]>(`${url}/cjoli/${uid}/forecasts`);
  return data;
};

export const getMatchForecasts = async (uid: string, matchId: number) => {
  const { data } = await axios.get<MatchForecast[]>(
    `${url}/cjoli/${uid}/match/${matchId}/forecasts`,
  );
  return data;
};

export const saveForecast = async (uid: string, forecast: Forecast) => {
  await axios.post(`${url}/cjoli/${uid}/forecast`, forecast);
};

export const removeForecast = async (uid: string, matchId: number) => {
  await axios.delete(`${url}/cjoli/${uid}/forecast/${matchId}`);
};

// the answer has the code, as password
export const createPlayer = async (login: string) => {
  const { data } = await axios.post<User>(`${url}/user/player`, { login });
  return data;
};

// empty for an account with a password
export const getCode = async () => {
  const { data } = await axios.get<string>(`${url}/user/code`);
  return data || "";
};
