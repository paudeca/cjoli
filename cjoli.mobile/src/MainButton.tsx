import { Pressable, StyleSheet, Text } from "react-native";
import { useTheme } from "./ThemeContext";

interface MainButtonProps {
  label: string;
  isDisabled?: boolean;
  onPress: () => void;
}

const MainButton = ({ label, isDisabled, onPress }: MainButtonProps) => {
  const { secondary, onSecondary } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      disabled={isDisabled}
      style={[
        styles.button,
        { backgroundColor: secondary, opacity: isDisabled ? 0.5 : 1 },
      ]}
      onPress={onPress}
    >
      <Text style={[styles.label, { color: onSecondary }]}>{label}</Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    borderRadius: 8,
    justifyContent: "center",
    minHeight: 48,
  },
  label: { fontSize: 16, fontWeight: "bold" },
});

export default MainButton;
