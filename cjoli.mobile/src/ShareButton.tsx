import { Stack } from "expo-router";
import { Pressable, Share, StyleSheet, Text } from "react-native";
import { SITE } from "./api";
import { t } from "./i18n";
import { useTheme } from "./ThemeContext";

interface ShareButtonProps {
  text: string;
  // of the same page on the website
  path: string;
}

// in the header of the screen: opens the share menu of the phone
const ShareButton = ({ text, path }: ShareButtonProps) => {
  const { onPrimary } = useTheme();
  return (
    <Stack.Screen
      options={{
        headerRight: () => (
          <Pressable
            accessibilityRole="button"
            style={styles.button}
            onPress={() => Share.share({ message: `${text}\n${SITE}/${path}` })}
          >
            <Text style={[styles.text, { color: onPrimary }]}>
              {t("share")}
            </Text>
          </Pressable>
        ),
      }}
    />
  );
};

const styles = StyleSheet.create({
  button: { justifyContent: "center", minHeight: 48, paddingHorizontal: 8 },
  text: { fontSize: 16, fontWeight: "600" },
});

export default ShareButton;
