import { Stack } from "expo-router";
import { Pressable, Share, StyleSheet, Text } from "react-native";

const SITE = "https://cjoli-hockey.com";

interface ShareButtonProps {
  text: string;
  // of the same page on the website
  path: string;
}

// in the header of the screen: opens the share menu of the phone
const ShareButton = ({ text, path }: ShareButtonProps) => (
  <Stack.Screen
    options={{
      headerRight: () => (
        <Pressable
          accessibilityRole="button"
          style={styles.button}
          onPress={() => Share.share({ message: `${text}\n${SITE}/${path}` })}
        >
          <Text style={styles.text}>Partager</Text>
        </Pressable>
      ),
    }}
  />
);

const styles = StyleSheet.create({
  button: { justifyContent: "center", minHeight: 48, paddingHorizontal: 8 },
  text: { color: "white", fontSize: 16, fontWeight: "600" },
});

export default ShareButton;
