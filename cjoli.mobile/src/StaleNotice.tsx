import dayjs from "dayjs";
import { StyleSheet, Text } from "react-native";

// shown above the last loaded data when an update fails
const StaleNotice = ({ updatedAt }: { updatedAt: number }) => (
  <Text accessibilityLiveRegion="polite" style={styles.notice}>
    Actualisation impossible. Données du {dayjs(updatedAt).format("D MMM à LT")}.
  </Text>
);

const styles = StyleSheet.create({
  notice: {
    backgroundColor: "#fef3c7",
    color: "#78350f",
    padding: 12,
    textAlign: "center",
  },
});

export default StaleNotice;
