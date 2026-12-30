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
      accessibilityLabel={
        isMissing ? "Photo indisponible" : "Agrandir la photo"
      }
      disabled={isMissing}
      style={styles.tile}
      onPress={onOpen}
    >
      {isMissing ? (
        <Text style={styles.message}>Photo indisponible</Text>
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
  const { uid } = useLocalSearchParams<{ uid: string }>();
  const insets = useSafeAreaInsets();
  const [openIndex, setOpenIndex] = useState<number>();
  const [tab, setTab] = useState<"gallery" | "waiting">("gallery");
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
      Alert.alert(
        "Merci !",
        "La photo est masquée. Un administrateur décidera.",
      );
      refetch();
    } catch {
      Alert.alert("Impossible de signaler la photo.", "Réessayez plus tard.");
    }
  };

  const confirmReport = (photo: Message) =>
    Alert.alert(
      "Signaler cette photo ?",
      "Elle sera masquée, puis un administrateur décidera de la retirer ou non.",
      [
        { text: "Annuler", style: "cancel" },
        { text: "Signaler", onPress: () => report(photo) },
      ],
    );
  // the viewer closes with the last photo
  const closeAfter = async (count: number, action: Promise<void>) => {
    await action;
    if (count >= photos.length) setOpenIndex(undefined);
  };
  const publishOne = ({ id }: Message) => closeAfter(1, publish([id]));
  const confirmPublishAll = () =>
    Alert.alert(
      `Valider ces ${photos.length} photos ?`,
      photos.some((p) => p.isReported)
        ? "⚠️ Une photo signalée en fait partie. Tout le monde pourra les voir."
        : "Tout le monde pourra les voir.",
      [
        { text: "Annuler", style: "cancel" },
        { text: "Valider", onPress: () => publish(photos.map((p) => p.id)) },
      ],
    );
  const confirmRemove = ({ id }: Message) =>
    Alert.alert("Supprimer cette photo ?", "Elle sera perdue pour toujours.", [
      { text: "Annuler", style: "cancel" },
      {
        text: "Supprimer",
        style: "destructive",
        onPress: () => closeAfter(1, remove(id)),
      },
    ]);

  return (
    <>
      <Stack.Screen options={{ title: "Photos" }} />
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
                    { id: "gallery", label: "Galerie" },
                    {
                      id: "waiting",
                      label: `À valider${totalWaiting ? ` (${totalWaiting})` : ""}`,
                    },
                  ]}
                  selected={tab}
                  onSelect={setTab}
                />
              )}
              {!isWaiting && <SendPhotos uid={uid} />}
              {isWaiting && photos.length > 1 && (
                <MainButton
                  label={`Valider les ${photos.length} photos affichées`}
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
                        <Text style={styles.message}>⚠️ Signalée</Text>
                      )}
                      <MainButton
                        label="Valider"
                        isDisabled={isRunning}
                        onPress={() => publishOne(photo)}
                      />
                      <MainButton
                        label="Supprimer"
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
              {isWaiting ? "Aucune photo à valider." : "Pas encore de photo."}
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
                  { label: "Valider", onPress: publishOne },
                  { label: "Supprimer", onPress: confirmRemove },
                ]
              : [
                  { label: "Signaler", onPress: confirmReport },
                  { label: "Partager", onPress: sharePhoto },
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
