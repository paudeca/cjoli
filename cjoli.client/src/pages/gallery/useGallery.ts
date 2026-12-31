import { useInfiniteQuery, useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useApi } from "../../hooks/useApi";
import { useToast } from "../../hooks/useToast";
import useUid from "../../hooks/useUid";
import { getGallery, reportPhoto } from "../../services/cjoliService";
import { publishMessages } from "../../services/settingService";

export type GalleryTab = "gallery" | "waiting" | "hidden";

// the photos and what we can do with them
export const useGallery = (tab: GalleryTab) => {
  const uid = useUid();
  const { t } = useTranslation();
  const { showToast } = useToast();
  const { updateMessage, deleteMessage } = useApi();

  const query = useInfiniteQuery({
    queryKey: ["gallery", uid, tab],
    queryFn: ({ pageParam }) =>
      getGallery(uid, pageParam, tab == "gallery" ? undefined : tab),
    initialPageParam: 0,
    getNextPageParam: ({ page, pageSize, total }) =>
      (page + 1) * pageSize < total ? page + 1 : undefined,
  });
  const onSuccess = () => query.refetch();

  const update = useMutation(updateMessage({ uid, onSuccess }));
  const remove = useMutation(deleteMessage({ uid, onSuccess }));
  const publish = useMutation({
    mutationFn: (ids: number[]) => publishMessages(uid, ids),
    onSuccess,
  });
  const report = useMutation({
    mutationFn: (id: number) => reportPhoto(uid, id),
    onSuccess: () => {
      showToast(
        "success",
        t(
          "gallery.reported",
          "Thank you! The photo is hidden until an administrator decides.",
        ),
      );
      return onSuccess();
    },
    onError: () =>
      showToast(
        "danger",
        t("gallery.reportError", "Unable to report the photo. Try later."),
      ),
  });

  return { query, update, remove, publish, report };
};
