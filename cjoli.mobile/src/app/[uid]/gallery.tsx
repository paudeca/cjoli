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
import PhotoViewer from "../../PhotoViewer";
import QueryStatus from "../../QueryStatus";
import SendPhotos from "../../SendPhotos";
import { useRefresh } from "../../useRefresh";

const Photo = ({ url, onOpen }: { url: string; onOpen: () => void }) => {
  const [isMissing, setIsMissing] = useState(false);
  return (
    <Pressable
      accessibilityRole="imagebutton"
      accessibilityLabel={isMissing ? "Photo indisponible" : "Agrandir la photo"}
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
  const {
    data,
    isPending,
    refetch,
    hasNextPage,
    isFetching,
    isFetchingNextPage,
    fetchNextPage,
  } = useInfiniteQuery(galleryQuery(uid));
  const refreshControl = useRefresh(refetch);
  const photos = getPhotos(data?.pages ?? []);
  const loadMore = () => {
    if (hasNextPage && !isFetching) fetchNextPage();
  };
  const report = async ({ id }: Message) => {
    setOpenIndex(undefined);
    try {
      await reportPhoto(uid, id);
      Alert.alert("Merci !", "La photo est masquée. Un administrateur décidera.");
      refetch();
    } catch {
      Alert.alert("Impossible de signaler la photo.", "Réessayez plus tard.");
    }
  };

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
          ListHeaderComponent={<SendPhotos uid={uid} />}
          renderSectionHeader={({ section }) => (
            <Text accessibilityRole="header" style={styles.title}>
              {section.title}
            </Text>
          )}
          renderItem={({ item: row }) => (
            <View style={styles.row}>
              {row.map((photo) => (
                <Photo
                  key={photo.id}
                  url={photo.thumbUrl ?? photo.mediaUrl}
                  onOpen={() => setOpenIndex(photos.indexOf(photo))}
                />
              ))}
            </View>
          )}
          onEndReached={loadMore}
          ListEmptyComponent={
            <Text style={styles.message}>Pas encore de photo.</Text>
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
          onReport={report}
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
    // a last photo alone keeps the width of a column
    flex: 0.5,
    justifyContent: "center",
    overflow: "hidden",
  },
  image: { height: "100%", width: "100%" },
  row: { flexDirection: "row", gap: 12 },
  title: { color: "white", fontSize: 18, fontWeight: "bold", marginTop: 8 },
  message: { color: "white", fontSize: 16, textAlign: "center" },
});

export default GalleryScreen;
