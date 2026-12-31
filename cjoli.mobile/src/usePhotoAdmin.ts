import {
  infiniteQueryOptions,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useState } from "react";
import { Alert } from "react-native";
import type { Gallery } from "../../cjoli.client/src/models";
import { galleryQuery, rankingQuery } from "./api";
import { getNextPage } from "./gallery";
import { t } from "./i18n";
import { call, getPath, HttpError, usePlayer, userQuery } from "./player";
import { getRights } from "./scoring";

// the photos to validate, only sent to an admin
export const waitingQuery = (uid: string) =>
  infiniteQueryOptions({
    // refreshed with the gallery
    queryKey: [...galleryQuery(uid).queryKey, "waiting"],
    queryFn: async ({ pageParam }): Promise<Gallery> =>
      JSON.parse(
        await call(`${getPath(uid)}/gallery/${pageParam}?waiting=true`),
      ),
    initialPageParam: 0,
    getNextPageParam: getNextPage,
  });

const getMessages = (): Record<number, string> => ({
  401: t("signInForPhotos"),
  403: t("noRights"),
});

// what an admin does with the photos
export const usePhotoAdmin = (uid: string) => {
  const client = useQueryClient();
  const [isRunning, setIsRunning] = useState(false);
  const { data: ranking } = useQuery(rankingQuery(uid));
  const { data: user } = useQuery(userQuery(usePlayer()?.id));

  const run = async (action: () => Promise<unknown>) => {
    if (isRunning) return;
    setIsRunning(true);
    try {
      await action();
    } catch (e) {
      Alert.alert(
        t("notSaved"),
        (e instanceof HttpError && getMessages()[e.status]) ||
          t("checkConnection"),
      );
    } finally {
      // also after a failure: the answer can be lost once the change is saved
      await client.invalidateQueries({ queryKey: galleryQuery(uid).queryKey });
      setIsRunning(false);
    }
  };

  const path = `setting/${encodeURIComponent(uid)}`;
  return {
    isAdmin: !!ranking && getRights(user, ranking.tourney.id).isAdmin,
    isRunning,
    publish: (ids: number[]) =>
      run(() => call(`${path}/messages/publish`, ids)),
    remove: (id: number) =>
      run(() => call(`${path}/message/${id}`, undefined, undefined, "DELETE")),
  };
};
