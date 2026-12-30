import { Alert, Button, Chip, Spinner } from "@heroui/react";
import { useEffect, useRef, useState } from "react";
import { Image } from "react-bootstrap-icons";
import { Trans, useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router-dom";
import CJoliCard from "../components/CJoliCard";
import CJoliSection from "../components/CJoliSection";
import CJoliTabs from "../components/CJoliTabs";
import Loading from "../components/Loading";
import { useCJoli } from "../hooks/useCJoli";
import { useModal } from "../hooks/useModal";
import { useServer } from "../hooks/useServer";
import { useUser } from "../hooks/useUser";
import ConfirmationModal from "../modals/ConfirmationModal";
import { Message } from "../models";
import PhotoActions from "./gallery/PhotoActions";
import PhotoGrid from "./gallery/PhotoGrid";
import PhotoViewer from "./gallery/PhotoViewer";
import { useGallery } from "./gallery/useGallery";

const Gallery = ({ isWaiting }: { isWaiting: boolean }) => {
  const { register, path } = useServer();
  const { isAdmin } = useUser();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { setShow: showUploadImage } = useModal("uploadImage");
  const { setShowWithData: showConfirmDelete } = useModal<Message>(
    "confirmDeleteMessage",
  );
  const { query, update, remove, publish, report } = useGallery(isWaiting);
  const { data, refetch, hasNextPage, isFetching, fetchNextPage } = query;
  const [openIndex, setOpenIndex] = useState<number>();
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    register("updateRanking", () => {
      refetch();
    });
  }, [register, refetch]);

  const loadMore = () => {
    if (hasNextPage && !isFetching) fetchNextPage();
  };

  const loaded = data?.pages.length ?? 0;
  useEffect(() => {
    if (!end.current || !hasNextPage || isFetching) return;
    // called at once when the end is already visible
    const observer = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && fetchNextPage(),
      { rootMargin: "400px" },
    );
    observer.observe(end.current);
    return () => observer.disconnect();
  }, [loaded, hasNextPage, isFetching, fetchNextPage]);

  // a photo published between two pages moves the last one to the next page
  const photos = [
    ...new Map(
      data?.pages.flatMap((p) => p.messages).map((m) => [m.id, m]),
    ).values(),
  ];
  const selected = photos
    .map((p) => p.id)
    .filter((i) => selectedIds.includes(i));
  const totalWaiting = data?.pages[0].totalWaiting ?? 0;

  return (
    <Loading ready={!query.isLoading}>
      <CJoliSection>
        {isAdmin && (
          <CJoliTabs
            tabs={[
              { id: "gallery", label: t("menu.gallery", "Gallery") },
              {
                id: "waiting",
                label: (
                  <span className="inline-flex items-center gap-2">
                    {t("gallery.waiting", "Waiting")}
                    {totalWaiting > 0 && (
                      <Chip variant="primary" color="warning">
                        {totalWaiting}
                      </Chip>
                    )}
                  </span>
                ),
              },
            ]}
            onSelect={(key) => navigate(`${path}gallery/${key}`)}
            active={isWaiting ? "waiting" : "gallery"}
          />
        )}
        <CJoliCard className="p-3">
          {!isWaiting && (
            <Button className="mb-3" onPress={() => showUploadImage(true)}>
              <Trans i18nKey="gallery.sendPhoto">Send your best photos</Trans>
              <Image />
            </Button>
          )}
          {photos.length == 0 && (
            <Alert status="warning">
              <Alert.Indicator />
              <Alert.Content>
                <Alert.Title>
                  {isWaiting
                    ? t("gallery.noWaiting", "No photo to validate")
                    : t("home.noImage", "No photos for the tourney")}
                </Alert.Title>
              </Alert.Content>
            </Alert>
          )}
          {isWaiting && photos.length > 0 && (
            <div className="sticky top-0 z-10 mb-3 flex flex-wrap gap-2 bg-white py-2">
              <Button
                variant="outline"
                onPress={() =>
                  setSelectedIds(
                    selected.length < photos.length
                      ? photos.map((p) => p.id)
                      : [],
                  )
                }
              >
                {selected.length < photos.length
                  ? t("gallery.selectAll", "Select all")
                  : t("gallery.selectNone", "Select none")}
              </Button>
              <Button
                isDisabled={selected.length == 0 || publish.isPending}
                onPress={() => publish.mutate(selected)}
              >
                {t("gallery.publish", "Validate")} ({selected.length})
              </Button>
            </div>
          )}
          <PhotoGrid
            photos={photos}
            onOpen={setOpenIndex}
            renderActions={
              isAdmin
                ? (photo) => (
                    <PhotoActions
                      photo={photo}
                      isWaiting={isWaiting}
                      isSelected={selected.includes(photo.id)}
                      onSelect={() =>
                        setSelectedIds((ids) =>
                          ids.includes(photo.id)
                            ? ids.filter((id) => id != photo.id)
                            : [...ids, photo.id],
                        )
                      }
                      onPublish={() => publish.mutate([photo.id])}
                      onHide={() =>
                        update.mutate({ ...photo, isPublished: false })
                      }
                      onDelete={() => showConfirmDelete(true, photo)}
                    />
                  )
                : undefined
            }
          />
          <div ref={end} className="flex justify-center">
            {query.isFetchingNextPage && <Spinner />}
          </div>
        </CJoliCard>
      </CJoliSection>
      {openIndex != undefined && photos.length > 0 && (
        <PhotoViewer
          photos={photos}
          total={data?.pages[0].total ?? 0}
          start={openIndex}
          onClose={() => setOpenIndex(undefined)}
          onLoadMore={loadMore}
          onReport={
            isWaiting
              ? undefined
              : (photo) => {
                  setOpenIndex(undefined);
                  report.mutate(photo.id);
                }
          }
        />
      )}
      <ConfirmationModal<Message>
        id="confirmDeleteMessage"
        title={t("gallery.deleteTitle", "Delete the photo")}
        onConfirm={async (message) => {
          remove.mutate(message);
          return true;
        }}
      >
        {t("gallery.deleteConfirm", "Delete this photo for good?")}
      </ConfirmationModal>
    </Loading>
  );
};

const GalleryPage = () => {
  useCJoli("gallery");
  const { mode } = useParams();
  // a tab starts without the selection of the other one
  return <Gallery key={mode} isWaiting={mode == "waiting"} />;
};

export default GalleryPage;
