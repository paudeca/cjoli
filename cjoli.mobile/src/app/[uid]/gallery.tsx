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
import { usePhotoAdmin, waitingQuery } from "../../usePhotoAdmin";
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

const GalleryScreen = () => {
  const { uid, tab: firstTab } = useLocalSearchParams<{
    uid: string;
    tab?: "waiting";
  }>();
  const insets = useSafeAreaInsets();
  const [openIndex, setOpenIndex] = useState<number>();
  const [tab, setTab] = useState<"gallery" | "waiting">(firstTab ?? "gallery");
  const { isAdmin, isRunning, publish, remove } = usePhotoAdmin(uid);
  const isWaiting = isAdmin && tab == "waiting";
  const {
    data,
    isPending,
    refetch,
    hasNextPage,
    isFetching,
    isFetchingNextPage,
    fetchNextPage,
  } = useInfiniteQuery(isWaiting ? waitingQuery(uid) : galleryQuery(uid));
  const refreshControl = useRefresh(refetch);
  const totalWaiting = data?.pages[0].totalWaiting ?? 0;
  // without the rights the server answers with the published ones
  const photos = getPhotos(data?.pages ?? []).filter(
    (photo) => photo.isPublished != isWaiting,
  );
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
  const publishOne = ({ id }: Message) => closeAfter(1, publish([id]));
  const confirmPublishAll = () =>
    Alert.alert(
      t("publishConfirm", { count: photos.length }),
      photos.some((p) => p.isReported)
        ? t("publishReported")
        : t("publishHelp"),
      [
        { text: t("cancel"), style: "cancel" },
        { text: t("publish"), onPress: () => publish(photos.map((p) => p.id)) },
      ],
    );
  const confirmRemove = ({ id }: Message) =>
    Alert.alert(t("removePhoto"), t("removePhotoHelp"), [
      { text: t("cancel"), style: "cancel" },
      {
        text: t("remove"),
        style: "destructive",
        onPress: () => closeAfter(1, remove(id)),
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
                  ]}
                  selected={tab}
                  onSelect={setTab}
                />
              )}
              {!isWaiting && <SendPhotos uid={uid} />}
              {isWaiting && photos.length > 1 && (
                <MainButton
                  label={t("publishShown", { count: photos.length })}
                  isDisabled={isRunning}
                  onPress={confirmPublishAll}
                />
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
                  {isWaiting && (
                    <>
                      {photo.isReported && (
                        <Text style={styles.message}>⚠️ {t("isReported")}</Text>
                      )}
                      <MainButton
                        label={t("publish")}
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
              {isWaiting ? t("noWaiting") : t("noPhoto")}
            </Text>
          }
          ListFooterComponent={
            isFetchingNextPage ? <ActivityIndicator color="white" /> : undefined
          }
        />
      ) : (
        <QueryStatus isPending={isPending} onRetry={refetch} />
      )}
      {data && openIndex != undefined && photos.length > 0 && (
        <PhotoViewer
          photos={photos}
          total={data.pages[0].total}
          start={openIndex}
          onClose={() => setOpenIndex(undefined)}
          onLoadMore={loadMore}
          isRunning={isRunning}
          actions={
            isWaiting
              ? [
                  { label: t("publish"), onPress: publishOne },
                  { label: t("remove"), onPress: confirmRemove },
                ]
              : [
                  { label: t("report"), onPress: confirmReport },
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
  message: { color: "white", fontSize: 16, textAlign: "center" },
});

export default GalleryScreen;
