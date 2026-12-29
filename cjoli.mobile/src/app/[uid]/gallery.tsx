import { useInfiniteQuery } from "@tanstack/react-query";
import { Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { galleryQuery } from "../../api";
import { getPhotos } from "../../gallery";
import QueryStatus from "../../QueryStatus";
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
  const [openUrl, setOpenUrl] = useState<string>();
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
  const close = () => setOpenUrl(undefined);

  return (
    <>
      <Stack.Screen options={{ title: "Photos" }} />
      {data ? (
        <FlatList
          data={getPhotos(data.pages)}
          keyExtractor={(photo) => String(photo.id)}
          numColumns={2}
          refreshControl={refreshControl}
          columnWrapperStyle={{ gap: 12 }}
          contentContainerStyle={{
            gap: 12,
            padding: 16,
            paddingBottom: insets.bottom + 16,
          }}
          renderItem={({ item: { mediaUrl } }) => (
            <Photo url={mediaUrl} onOpen={() => setOpenUrl(mediaUrl)} />
          )}
          onEndReached={() => hasNextPage && !isFetching && fetchNextPage()}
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
      <Modal
        visible={!!openUrl}
        animationType="fade"
        // the back button of Android
        onRequestClose={close}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Fermer la photo"
          style={styles.full}
          onPress={close}
        >
          <Image
            source={{ uri: openUrl }}
            resizeMode="contain"
            style={styles.image}
          />
        </Pressable>
      </Modal>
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
  full: { backgroundColor: "black", flex: 1 },
  message: { color: "white", fontSize: 16, textAlign: "center" },
});

export default GalleryScreen;
