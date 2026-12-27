import { Alert, Button, Chip } from "@heroui/react";
import CJoliCard from "../components/CJoliCard";
import CJoliSection from "../components/CJoliSection";
import { useCJoli } from "../hooks/useCJoli";
import Loading from "../components/Loading";
import { useEffect, useState } from "react";
import { useServer } from "../hooks/useServer";
import { useApi } from "../hooks/useApi";
import { useMutation, useQuery } from "@tanstack/react-query";
import useUid from "../hooks/useUid";
import { useModal } from "../hooks/useModal";
import useScreenSize from "../hooks/useScreenSize";
import { useUser } from "../hooks/useUser";
import CJoliTabs from "../components/CJoliTabs";
import { useNavigate, useParams } from "react-router-dom";
import ConfirmationModal from "../modals/ConfirmationModal";
import { Message } from "../models";
import { Trans, useTranslation } from "react-i18next";
import { Image } from "react-bootstrap-icons";
import GalleryPagination from "./gallery/GalleryPagination";

/* eslint-disable complexity */
/* eslint-disable max-lines-per-function */
const GalleryPage = () => {
  const { gallery } = useCJoli("gallery");
  const { register, path } = useServer();
  const { getGallery, updateMessage, deleteMessage } = useApi();
  const uid = useUid();
  const { setShowWithData: showImage } = useModal<string>("image");
  const { setShowWithData: showConfirmDeleteMessage } = useModal<Message>(
    "confirmDeleteMessage",
  );
  const { setShow: showUploadImage } = useModal("uploadImage");

  const { isMobile } = useScreenSize();
  const { isAdmin } = useUser();
  const { mode } = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const isWaiting = mode == "waiting";

  const [page, setPage] = useState(gallery?.page ?? 0);
  const { isLoading, refetch } = useQuery(
    getGallery(uid, page, isWaiting, false),
  );

  const { mutate: doUpdateMessage } = useMutation(
    updateMessage({
      uid,
      onSuccess: refetch,
    }),
  );
  const { mutate: doDeleteMessage } = useMutation(
    deleteMessage({
      uid,
      onSuccess: refetch,
    }),
  );

  const publish = (message: Message, isPublished: boolean) =>
    doUpdateMessage({ ...message, isPublished });

  useEffect(() => {
    register("updateRanking", async () => {
      refetch();
    });
  }, [register, refetch]);

  const count = isMobile ? 2 : 4;
  const messages = gallery?.messages ?? [];

  const total = gallery?.total ?? 0;
  const totalWaiting = gallery?.totalWaiting ?? 0;
  const pageSize = gallery?.pageSize ?? 1;
  const pages = Math.ceil(total / pageSize);

  return (
    <Loading ready={!isLoading}>
      <CJoliSection>
        {isAdmin && (
          <CJoliTabs
            tabs={[
              { id: "gallery", label: t("menu.gallery", "Gallery") },
              {
                id: "waiting",
                label: (
                  <span className="inline-flex items-center gap-2">
                    Waiting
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
          {messages.length == 0 && (
            <Alert status="warning">
              <Alert.Indicator />
              <Alert.Content>
                <Alert.Title>
                  <Trans i18nKey="home.noImage">
                    No photos for the tourney
                  </Trans>
                </Alert.Title>
              </Alert.Content>
            </Alert>
          )}
          <div className="flex gap-3">
            {[...Array(count).keys()].map((col) => (
              <div key={col} className="flex min-w-0 flex-1 flex-col gap-3">
                {messages
                  .filter((_, i) => i % count == col)
                  .map((m) => (
                    <div key={m.id}>
                      <button
                        type="button"
                        aria-label={t("menu.gallery", "Gallery")}
                        className="block w-full cursor-pointer"
                        onClick={() => showImage(true, m.mediaUrl)}
                      >
                        <img
                          src={m.mediaUrl}
                          alt=""
                          loading="lazy"
                          className="w-full rounded-xl"
                        />
                      </button>
                      {isAdmin && (
                        <div className="mt-1 flex flex-wrap gap-2">
                          {isWaiting ? (
                            <>
                              <Button
                                size="sm"
                                onPress={() => publish(m, true)}
                              >
                                Valid
                              </Button>
                              <Button
                                size="sm"
                                variant="danger"
                                onPress={() =>
                                  showConfirmDeleteMessage(true, m)
                                }
                              >
                                {t("button.delete", "Delete")}
                              </Button>
                            </>
                          ) : (
                            <Button
                              size="sm"
                              variant="danger-soft"
                              onPress={() => publish(m, false)}
                            >
                              Remove
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
              </div>
            ))}
          </div>
          <GalleryPagination page={page} pages={pages} onChange={setPage} />
        </CJoliCard>
      </CJoliSection>
      <ConfirmationModal<Message>
        id="confirmDeleteMessage"
        title="Delete Message"
        onConfirm={async (message) => {
          doDeleteMessage(message);
          return true;
        }}
      >
        Are you sure you want to remove this message?
      </ConfirmationModal>
    </Loading>
  );
};

export default GalleryPage;
