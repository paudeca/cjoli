import { Pressable, StyleSheet, Text } from "react-native";
import { useTheme } from "./ThemeContext";

interface MainButtonProps {
  label: string;
  // when the label is too short alone
  accessibilityLabel?: string;
  isDisabled?: boolean;
  isOutline?: boolean;
  onPress: () => void;
}

const MainButton = ({
  label,
  accessibilityLabel,
  isDisabled,
  isOutline,
  onPress,
}: MainButtonProps) => {
  const { secondary, onSecondary } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      disabled={isDisabled}
      style={[
        styles.button,
        { backgroundColor: secondary, opacity: isDisabled ? 0.5 : 1 },
        isOutline && styles.outline,
      ]}
      onPress={onPress}
    >
      <Text style={[styles.label, { color: isOutline ? "black" : onSecondary }]}>{label}</Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    borderRadius: 8,
    justifyContent: "center",
    minHeight: 48,
    paddingHorizontal: 12,
  },
  outline: {
    backgroundColor: "white",
    borderColor: "#9ca3af",
    borderWidth: 1,
  },
  label: { fontSize: 16, fontWeight: "bold", textAlign: "center" },
});

export default MainButton;
