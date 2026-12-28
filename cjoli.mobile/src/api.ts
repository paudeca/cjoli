import { queryOptions } from "@tanstack/react-query";
import type { Ranking, Tourney } from "../../cjoli.client/src/models";
import { parseSaved, toSaved } from "./saved";
import { readFile, writeFile } from "./storage";

export const URL = "https://cjoliserver.azurewebsites.net";

// starts with the last answer kept on the phone, then updates it
const createQuery = <T>(path: string) => {
  const file = `${encodeURIComponent(path)}.json`;
  const readSaved = () => parseSaved<T>(readFile(file));
  return queryOptions({
    queryKey: [path],
    queryFn: async (): Promise<T> => {
      const response = await fetch(`${URL}/cjoli/${path}`, {
        // React Native waits forever by default
        signal: AbortSignal.timeout(20000),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const json = await response.text();
      // parsed first: the login page of a public Wi-Fi must not replace the data
      const data = JSON.parse(json);
      writeFile(file, toSaved(json));
      return data;
    },
    initialData: () => readSaved()?.data,
    initialDataUpdatedAt: () => readSaved()?.updatedAt,
  });
};

export const tourneysQuery = createQuery<Tourney[]>("tourneys");
export const rankingQuery = (uid: string) =>
  createQuery<Ranking>(`${encodeURIComponent(uid)}/ranking`);
