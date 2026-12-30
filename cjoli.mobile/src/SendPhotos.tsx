import { launchImageLibraryAsync } from "expo-image-picker";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { sendPhoto } from "./api";
import { useTheme } from "./ThemeContext";

// without an account, like on the site
const SendPhotos = ({ uid }: { uid: string }) => {
  const { secondary, onSecondary } = useTheme();
  const [message, setMessage] = useState<string>();
  const [isSending, setIsSending] = useState(false);

  const send = async () => {
    const { assets } = await launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsMultipleSelection: true,
      selectionLimit: 10,
      // lighter: the server refuses more than 10 MB
      quality: 0.8,
    });
    if (!assets) return;
    setIsSending(true);
    let failed = 0;
    for (const [i, { uri }] of assets.entries()) {
      setMessage(`Envoi ${i + 1} sur ${assets.length}…`);
      try {
        await sendPhoto(uid, uri);
      } catch {
        failed++;
      }
    }
    setIsSending(false);
    setMessage(
      failed
        ? `${failed} sur ${assets.length} non envoyée${failed > 1 ? "s" : ""}. Réessayez.`
        : "Merci ! En attente de validation",
    );
  };

  return (
    <View style={styles.box}>
      <Pressable
        accessibilityRole="button"
        disabled={isSending}
        style={[
          styles.button,
          { backgroundColor: secondary, opacity: isSending ? 0.5 : 1 },
        ]}
        onPress={send}
      >
        <Text style={[styles.label, { color: onSecondary }]}>
          Envoyer des photos
        </Text>
      </Pressable>
      <Text accessibilityLiveRegion="polite" style={styles.message}>
        {message ?? "Vos photos seront visibles après validation."}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  box: { gap: 8 },
  button: {
    alignItems: "center",
    borderRadius: 8,
    justifyContent: "center",
    minHeight: 48,
  },
  label: { fontSize: 16, fontWeight: "bold" },
  message: { color: "white", textAlign: "center" },
});

export default SendPhotos;
