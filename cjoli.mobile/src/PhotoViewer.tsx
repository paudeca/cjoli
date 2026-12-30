import { File, Paths } from "expo-file-system";
import { shareAsync } from "expo-sharing";
import { useState } from "react";
import {
  Alert,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Message } from "../../cjoli.client/src/models";
import { t } from "./i18n";
import ZoomImage from "./ZoomImage";

interface PhotoViewerProps {
  photos: Message[];
  // also counts the photos not loaded yet
  total: number;
  start: number;
  onClose: () => void;
  onLoadMore: () => void;
  actions: { label: string; onPress: (photo: Message) => void }[];
  isRunning?: boolean;
}

export const sharePhoto = async ({
  id,
  mediaUrl,
  mediaContentType,
}: Message) => {
  const type = mediaContentType.split("/")[1];
  try {
    const file = await File.downloadFileAsync(
      mediaUrl,
      new File(Paths.cache, `cjoli-${id}.${type == "jpeg" ? "jpg" : type}`),
      { idempotent: true },
    );
    await shareAsync(file.uri, { mimeType: mediaContentType });
  } catch {
    Alert.alert(t("shareError"));
  }
};

const HeaderButton = ({
  label,
  isDisabled,
  onPress,
}: {
  label: string;
  isDisabled?: boolean;
  onPress: () => void;
}) => (
  <Pressable
    accessibilityRole="button"
    disabled={isDisabled}
    style={[styles.button, isDisabled && { opacity: 0.5 }]}
    onPress={onPress}
  >
    <Text style={styles.text}>{label}</Text>
  </Pressable>
);

const PhotoViewer = ({
  photos,
  total,
  start,
  onClose,
  onLoadMore,
  actions,
  isRunning,
}: PhotoViewerProps) => {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [index, setIndex] = useState(start);
  const [isZoomed, setIsZoomed] = useState(false);
  // the list is shorter once a photo is removed
  const current = Math.min(index, photos.length - 1);
  const slideHeight = height - insets.top - insets.bottom - HEADER;

  return (
    // onRequestClose: the back button of Android
    <Modal
      visible
      statusBarTranslucent
      navigationBarTranslucent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={[styles.screen, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          <Text style={[styles.text, styles.position]}>
            {t("position", { n: current + 1, total })}
          </Text>
          {actions.map(({ label, onPress }) => (
            <HeaderButton
              key={label}
              label={label}
              isDisabled={isRunning}
              onPress={() => onPress(photos[current])}
            />
          ))}
          <HeaderButton label={t("close")} onPress={onClose} />
        </View>
        <FlatList
          horizontal
          pagingEnabled
          scrollEnabled={!isZoomed}
          showsHorizontalScrollIndicator={false}
          data={photos}
          keyExtractor={({ id }) => String(id)}
          initialScrollIndex={start}
          getItemLayout={(_, i) => ({
            length: width,
            offset: width * i,
            index: i,
          })}
          // the photos are large: only the closest ones are loaded
          initialNumToRender={1}
          maxToRenderPerBatch={2}
          windowSize={3}
          onScroll={({ nativeEvent }) =>
            setIndex(Math.round(nativeEvent.contentOffset.x / width))
          }
          onEndReached={onLoadMore}
          renderItem={({ item, index: i }) => (
            <ZoomImage
              url={item.mediaUrl}
              width={width}
              height={slideHeight}
              isActive={i == current}
              onZoom={setIsZoomed}
            />
          )}
        />
      </View>
    </Modal>
  );
};

const HEADER = 56;

const styles = StyleSheet.create({
  screen: { backgroundColor: "black", flex: 1 },
  header: {
    alignItems: "center",
    flexDirection: "row",
    height: HEADER,
    paddingHorizontal: 8,
  },
  position: { flex: 1, paddingLeft: 8 },
  button: { justifyContent: "center", minHeight: 48, paddingHorizontal: 10 },
  text: { color: "white", fontSize: 16, fontWeight: "600" },
});

export default PhotoViewer;
