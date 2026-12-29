import { useInfiniteQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text } from "react-native";
import { galleryQuery } from "./api";
import { useTheme } from "./ThemeContext";

// hidden without photos, like in most tourneys
const GalleryLink = ({ uid }: { uid: string }) => {
  const { card } = useTheme();
  const router = useRouter();
  const { data } = useInfiniteQuery(galleryQuery(uid));
  const total = data?.pages[0].total;
  if (!total) return null;
  return (
    <Pressable
      accessibilityRole="button"
      style={[styles.card, card]}
      onPress={() =>
        router.push({ pathname: "/[uid]/gallery", params: { uid } })
      }
    >
      <Text style={styles.text}>📷 Photos ({total})</Text>
      <Text style={styles.text}>›</Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    alignItems: "center",
    backgroundColor: "white",
    borderRadius: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    minHeight: 48,
    paddingHorizontal: 12,
  },
  text: { fontSize: 16, fontWeight: "600" },
});

export default GalleryLink;
