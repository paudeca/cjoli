import { useInfiniteQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { galleryQuery } from "./api";
import { t } from "./i18n";
import { useTheme } from "./ThemeContext";

// the last photos. Also without photos: the first one is sent from there
const GalleryLink = ({ uid }: { uid: string }) => {
  const { card } = useTheme();
  const router = useRouter();
  const { data } = useInfiniteQuery(galleryQuery(uid));
  const { total = 0, messages = [] } = data?.pages[0] ?? {};
  return (
    <Pressable
      accessibilityRole="button"
      style={[styles.card, card]}
      onPress={() =>
        router.push({ pathname: "/[uid]/gallery", params: { uid } })
      }
    >
      <View style={styles.line}>
        <Text style={styles.text}>
          📷 {t("photos")}
          {total ? ` (${total})` : ""}
        </Text>
        <Text style={styles.text}>›</Text>
      </View>
      {messages.length > 0 && (
        <View style={styles.photos}>
          {messages.slice(0, 4).map((photo) => (
            <Image
              key={photo.id}
              source={{ uri: photo.thumbUrl ?? photo.mediaUrl }}
              // the photos of the phones are much larger than the tile
              resizeMethod="resize"
              style={styles.photo}
            />
          ))}
        </View>
      )}
      {data && total == 0 && <Text style={styles.help}>{t("firstPhoto")}</Text>}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: { backgroundColor: "white", borderRadius: 12, padding: 12 },
  line: { flexDirection: "row", justifyContent: "space-between" },
  text: { fontSize: 16, fontWeight: "600" },
  help: { color: "#4b5563" },
  photos: { flexDirection: "row", gap: 8, marginTop: 8 },
  photo: {
    aspectRatio: 1,
    backgroundColor: "#d1d5db",
    borderRadius: 8,
    // a photo alone keeps the size of a tile
    flex: 1,
    maxWidth: "24%",
  },
});

export default GalleryLink;
