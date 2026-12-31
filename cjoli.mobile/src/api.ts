import { infiniteQueryOptions, queryOptions } from "@tanstack/react-query";
import { File, UploadType } from "expo-file-system";
import type {
  Gallery,
  PlayerHistory,
  Ranking,
  Team,
  Tourney,
  TourneyResult,
} from "../../cjoli.client/src/models";
import { getNextPage } from "./gallery";
import { parseSaved, toSaved } from "./saved";
import type { Tries } from "./simulation";
import { readFile, writeFile } from "./storage";

// EXPO_PUBLIC_API_URL: a local server, to try without touching the real data
export const URL =
  process.env.EXPO_PUBLIC_API_URL ?? "https://cjoliserver.azurewebsites.net";

export const SITE = "https://cjoli-hockey.com";
// next to the APK, changed with it
const VERSION_URL =
  "https://cjolistorage.blob.core.windows.net/app/version.json";

const get = async (url: string) => {
  const response = await fetch(url, {
    // React Native waits forever by default
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.text();
};
const request = (path: string) => get(`${URL}/cjoli/${path}`);

export const latestVersionQuery = queryOptions({
  queryKey: ["version"],
  queryFn: async (): Promise<string> =>
    JSON.parse(await get(VERSION_URL)).version,
});

// starts with the last answer kept on the phone, then updates it
const createQuery = <T>(path: string) => {
  const file = `${encodeURIComponent(path)}.json`;
  const readSaved = () => parseSaved<T>(readFile(file));
  return queryOptions({
    queryKey: [path],
    queryFn: async (): Promise<T> => {
      const json = await request(path);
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
export const teamsQuery = createQuery<Team[]>("teams");
export const teamTourneysQuery = (teamId: number) =>
  createQuery<Tourney[]>(`tourneys/${teamId}`);
// the statistics of a team out of a tourney. Empty: all of them
export const teamScoresQuery = (teamId: number, season = "", category = "") =>
  createQuery<Ranking>(
    `team/${teamId}?${[
      season && `seasons=${encodeURIComponent(season)}`,
      category && `categories=${encodeURIComponent(category)}`,
    ]
      .filter(Boolean)
      .join("&")}`,
  );
export const tourneyResultQuery = (uid: string, teamId: number) =>
  createQuery<TourneyResult>(
    `${encodeURIComponent(uid)}/team/${teamId}/result`,
  );
export const rankingQuery = (uid: string) =>
  createQuery<Ranking>(`${encodeURIComponent(uid)}/ranking`);

// not kept on the phone: invented results
export const simulationQuery = (uid: string, tries: Tries) =>
  queryOptions({
    queryKey: [uid, "simulation", tries],
    // the live connection updates it
    staleTime: 60000,
    queryFn: async (): Promise<Ranking> => {
      const response = await fetch(
        `${URL}/cjoli/${encodeURIComponent(uid)}/simulation`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            Object.entries(tries).map(([matchId, score]) => ({
              matchId: Number(matchId),
              ...score,
            })),
          ),
          signal: AbortSignal.timeout(20000),
        },
      );
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.json();
    },
  });

export const playerHistoryQuery = (uid: string, teamId: number) =>
  createQuery<PlayerHistory[]>(
    `${encodeURIComponent(uid)}/team/${teamId}/playerHistory`,
  );

// not kept on the phone: the photos need the network
export const galleryQuery = (uid: string) =>
  infiniteQueryOptions({
    queryKey: [uid, "gallery"],
    queryFn: async ({ pageParam }): Promise<Gallery> =>
      JSON.parse(
        await request(`${encodeURIComponent(uid)}/gallery/${pageParam}`),
      ),
    initialPageParam: 0,
    getNextPageParam: getNextPage,
  });

// visible once an admin has validated it
export const sendPhoto = async (uid: string, uri: string) => {
  const { status } = await new File(uri).upload(
    `${URL}/cjoli/${encodeURIComponent(uid)}/upload`,
    { uploadType: UploadType.MULTIPART, fieldName: "files" },
  );
  if (status != 200) throw new Error(`HTTP ${status}`);
};

export const reportPhoto = async (uid: string, id: number) => {
  const { ok, status } = await fetch(
    `${URL}/cjoli/${encodeURIComponent(uid)}/gallery/${id}/report`,
    { method: "POST", signal: AbortSignal.timeout(20000) },
  );
  if (!ok) throw new Error(`HTTP ${status}`);
};
