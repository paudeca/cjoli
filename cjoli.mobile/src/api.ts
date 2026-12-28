import type { Ranking, Tourney } from "../../cjoli.client/src/models";

export const URL = "https://cjoliserver.azurewebsites.net";

const get = async <T>(path: string): Promise<T> => {
  const response = await fetch(`${URL}/cjoli/${path}`, {
    // React Native waits forever by default
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
};

export const getTourneys = () => get<Tourney[]>("tourneys");
export const getRanking = (uid: string) =>
  get<Ranking>(`${encodeURIComponent(uid)}/ranking`);
