import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { t } from "./i18n";

interface QueryStatusProps {
  isPending: boolean;
  onRetry: () => void;
}

// shown while a query has no data
const QueryStatus = ({ isPending, onRetry }: QueryStatusProps) => (
  <View style={styles.center}>
    {isPending ? (
      <ActivityIndicator
        size="large"
        color="white"
        accessibilityLabel={t("loading")}
      />
    ) : (
      <>
        <Text style={styles.message}>{t("notLoaded")}</Text>
        <Pressable
          accessibilityRole="button"
          style={styles.button}
          onPress={onRetry}
        >
          <Text style={styles.buttonText}>{t("retry")}</Text>
        </Pressable>
      </>
    )}
  </View>
);

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 16 },
  message: { color: "white", fontSize: 16, textAlign: "center" },
  button: {
    backgroundColor: "#952721",
    borderRadius: 8,
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  buttonText: { color: "white", fontWeight: "bold" },
});

export default QueryStatus;
