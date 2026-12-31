import { useInfiniteQuery } from "@tanstack/react-query";
import { Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  SectionList,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Message } from "../../../../cjoli.client/src/models";
import { galleryQuery, reportPhoto } from "../../api";
import { getDays, getPhotos } from "../../gallery";
import { t } from "../../i18n";
import MainButton from "../../MainButton";
import PhotoViewer, { sharePhoto } from "../../PhotoViewer";
import QueryStatus from "../../QueryStatus";
import SendPhotos from "../../SendPhotos";
import Tabs from "../../Tabs";
import { unpublishedQuery, usePhotoAdmin } from "../../usePhotoAdmin";
import { useRefresh } from "../../useRefresh";

const Photo = ({ url, onOpen }: { url: string; onOpen: () => void }) => {
  const [isMissing, setIsMissing] = useState(false);
  return (
    <Pressable
      accessibilityRole="imagebutton"
      accessibilityLabel={isMissing ? t("photoMissing") : t("openPhoto")}
      disabled={isMissing}
      style={styles.tile}
      onPress={onOpen}
    >
      {isMissing ? (
        <Text style={styles.message}>{t("photoMissing")}</Text>
      ) : (
        <Image
          source={{ uri: url }}
          // the photos of the phones are much larger than the tile
          resizeMethod="resize"
          style={styles.image}
          onError={() => setIsMissing(true)}
        />
      )}
    </Pressable>
  );
};

const Checkbox = ({
  isChecked,
  onPress,
}: {
  isChecked: boolean;
  onPress: () => void;
}) => (
  <Pressable
    accessibilityRole="checkbox"
    accessibilityLabel={t("selectPhoto")}
    accessibilityState={{ checked: isChecked }}
    style={styles.checkbox}
    onPress={onPress}
  >
    <View style={styles.box}>
      {isChecked && <Text style={styles.tick}>✓</Text>}
    </View>
  </Pressable>
);

type GalleryTab = "gallery" | "waiting" | "hidden";

const GalleryScreen = () => {
  const { uid, tab: firstTab } = useLocalSearchParams<{
    uid: string;
    tab?: "waiting";
  }>();
  const insets = useSafeAreaInsets();
  const [openIndex, setOpenIndex] = useState<number>();
  const [selectedTab, setTab] = useState<GalleryTab>(firstTab ?? "gallery");
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const { isAdmin, isRunning, publish, hide, remove } = usePhotoAdmin(uid);
  const tab = isAdmin ? selectedTab : "gallery";
  const isGallery = tab == "gallery";
  const {
    data,
    isPending,
    refetch,
    hasNextPage,
    isFetching,
    isFetchingNextPage,
    fetchNextPage,
  } = useInfiniteQuery(
    isGallery ? galleryQuery(uid) : unpublishedQuery(uid, tab),
  );
  const refreshControl = useRefresh(refetch);
  const { totalWaiting, totalHidden } = data?.pages[0] ?? {};
  // without the rights the server answers with the published ones
  const photos = getPhotos(data?.pages ?? []).filter(
    (photo) => photo.isPublished == isGallery,
  );
  const selected = photos.filter(({ id }) => selectedIds.includes(id));
  const publishLabel = tab == "hidden" ? t("restorePhoto") : t("publish");
  const loadMore = () => {
    if (hasNextPage && !isFetching) fetchNextPage();
  };
  const report = async ({ id }: Message) => {
    setOpenIndex(undefined);
    try {
      await reportPhoto(uid, id);
      Alert.alert(t("thanks"), t("reported"));
      refetch();
    } catch {
      Alert.alert(t("reportError"), t("retryLater"));
    }
  };

  const confirmReport = (photo: Message) =>
    Alert.alert(t("reportConfirm"), t("reportHelp"), [
      { text: t("cancel"), style: "cancel" },
      { text: t("report"), onPress: () => report(photo) },
    ]);
  // the viewer closes with the last photo
  const closeAfter = async (count: number, action: Promise<void>) => {
    await action;
    if (count >= photos.length) setOpenIndex(undefined);
  };
  const hideOne = (photo: Message) => closeAfter(1, hide(photo));
  const publishOne = ({ id }: Message) => closeAfter(1, publish([id]));
  const confirmPublish = (title: string, list: Message[]) =>
    Alert.alert(
      title,
      list.some((p) => p.isReported) ? t("publishReported") : t("publishHelp"),
      [
        { text: t("cancel"), style: "cancel" },
        { text: publishLabel, onPress: () => publish(list.map((p) => p.id)) },
      ],
    );
  const publishSelected = `${publishLabel} (${selected.length})`;
  const removeSelected = `${t("remove")} (${selected.length})`;
  const confirmRemove = ({ id }: Message) =>
    Alert.alert(t("removePhoto"), t("removePhotoHelp"), [
      { text: t("cancel"), style: "cancel" },
      {
        text: t("remove"),
        style: "destructive",
        onPress: () => closeAfter(1, remove([id])),
      },
    ]);

  return (
    <>
      <Stack.Screen options={{ title: t("photos") }} />
      {data ? (
        <SectionList
          sections={getDays(photos)}
          keyExtractor={([photo]) => String(photo.id)}
          stickySectionHeadersEnabled={false}
          refreshControl={refreshControl}
          contentContainerStyle={{
            gap: 12,
            padding: 16,
            paddingBottom: insets.bottom + 16,
          }}
          ListHeaderComponent={
            <View style={{ gap: 12 }}>
              {isAdmin && (
                <Tabs
                  tabs={[
                    { id: "gallery", label: t("gallery") },
                    {
                      id: "waiting",
                      label: `${t("waitingPhotos")}${totalWaiting ? ` (${totalWaiting})` : ""}`,
                    },
                    {
                      id: "hidden",
                      label: `${t("hiddenPhotos")}${totalHidden ? ` (${totalHidden})` : ""}`,
                    },
                  ]}
                  selected={tab}
                  onSelect={(id) => {
                    setSelectedIds([]);
                    setTab(id);
                  }}
                />
              )}
              {isGallery && <SendPhotos uid={uid} />}
              {tab == "waiting" && photos.length > 1 && (
                <>
                  <MainButton
                    label={t("sortPhotos")}
                    isDisabled={isRunning}
                    onPress={() => setOpenIndex(0)}
                  />
                  <MainButton
                    label={t("publishShown", { count: photos.length })}
                    isOutline
                    // not hidden: the photos would move under the finger
                    isDisabled={isRunning || selected.length > 0}
                    onPress={() =>
                      confirmPublish(
                        t("publishConfirm", { count: photos.length }),
                        photos,
                      )
                    }
                  />
                </>
              )}
            </View>
          }
          renderSectionHeader={({ section }) => (
            <Text accessibilityRole="header" style={styles.title}>
              {section.title}
            </Text>
          )}
          renderItem={({ item: row }) => (
            <View style={styles.row}>
              {row.map((photo) => (
                <View key={photo.id} style={styles.cell}>
                  <Photo
                    url={photo.thumbUrl ?? photo.mediaUrl}
                    onOpen={() => setOpenIndex(photos.indexOf(photo))}
                  />
                  {!isGallery && (
                    <>
                      <Checkbox
                        isChecked={selected.includes(photo)}
                        onPress={() =>
                          setSelectedIds((ids) =>
                            ids.includes(photo.id)
                              ? ids.filter((id) => id != photo.id)
                              : [...ids, photo.id],
                          )
                        }
                      />
                      {photo.isReported && (
                        <Text style={styles.message}>⚠️ {t("isReported")}</Text>
                      )}
                      <MainButton
                        label={publishLabel}
                        isDisabled={isRunning}
                        onPress={() => publishOne(photo)}
                      />
                      <MainButton
                        label={t("remove")}
                        isOutline
                        isDisabled={isRunning}
                        onPress={() => confirmRemove(photo)}
                      />
                    </>
                  )}
                </View>
              ))}
            </View>
          )}
          onEndReached={loadMore}
          ListEmptyComponent={
            <Text style={styles.message}>
              {
                {
                  gallery: t("noPhoto"),
                  waiting: t("noWaiting"),
                  hidden: t("noHidden"),
                }[tab]
              }
            </Text>
          }
          ListFooterComponent={
            isFetchingNextPage ? <ActivityIndicator color="white" /> : undefined
          }
        />
      ) : (
        <QueryStatus isPending={isPending} onRetry={refetch} />
      )}
      {/* always visible: the photos are chosen all along the list */}
      {selected.length > 0 && (
        <View style={[styles.selection, { paddingBottom: insets.bottom + 12 }]}>
          <View style={{ flex: 1 }}>
            <MainButton
              label={publishSelected}
              isDisabled={isRunning}
              onPress={() => confirmPublish(publishSelected, selected)}
            />
          </View>
          <View style={{ flex: 1 }}>
            <MainButton
              label={removeSelected}
              isOutline
              isDisabled={isRunning}
              onPress={() =>
                Alert.alert(removeSelected, t("removeForever"), [
                  { text: t("cancel"), style: "cancel" },
                  {
                    text: t("remove"),
                    style: "destructive",
                    onPress: () => remove(selected.map((p) => p.id)),
                  },
                ])
              }
            />
          </View>
        </View>
      )}
      {data && openIndex != undefined && photos.length > 0 && (
        <PhotoViewer
          photos={photos}
          total={data.pages[0].total}
          start={openIndex}
          onClose={() => setOpenIndex(undefined)}
          onLoadMore={loadMore}
          isRunning={isRunning}
          isSorting={!isGallery}
          actions={
            !isGallery
              ? [
                  { label: publishLabel, onPress: publishOne },
                  { label: t("remove"), onPress: confirmRemove },
                ]
              : [
                  isAdmin
                    ? { label: t("hidePhoto"), onPress: hideOne }
                    : { label: t("report"), onPress: confirmReport },
                  { label: t("share"), onPress: sharePhoto },
                ]
          }
        />
      )}
    </>
  );
};

const styles = StyleSheet.create({
  tile: {
    aspectRatio: 1,
    backgroundColor: "#374151",
    borderRadius: 12,
    justifyContent: "center",
    overflow: "hidden",
  },
  image: { height: "100%", width: "100%" },
  // a last photo alone keeps the width of a column
  cell: { flex: 0.5, gap: 8 },
  row: { flexDirection: "row", gap: 12 },
  title: { color: "white", fontSize: 18, fontWeight: "bold", marginTop: 8 },
  // on the corner of the photo, large enough for a finger
  checkbox: { left: 0, padding: 8, position: "absolute", top: 0 },
  box: {
    alignItems: "center",
    backgroundColor: "white",
    borderColor: "#4b5563",
    borderRadius: 6,
    borderWidth: 2,
    height: 32,
    justifyContent: "center",
    width: 32,
  },
  tick: { color: "black", fontSize: 20, fontWeight: "bold", lineHeight: 24 },
  selection: {
    backgroundColor: "white",
    flexDirection: "row",
    gap: 12,
    padding: 12,
  },
  message: { color: "white", fontSize: 16, textAlign: "center" },
});

export default GalleryScreen;
