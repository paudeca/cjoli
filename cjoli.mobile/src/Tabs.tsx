import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTheme } from "./ThemeContext";

interface TabsProps<T> {
  tabs: { id: T; label: string }[];
  selected: T;
  onSelect: (id: T) => void;
}

const Tabs = <T extends string | number>({
  tabs,
  selected,
  onSelect,
}: TabsProps<T>) => {
  const { secondary, onPrimary, onSecondary } = useTheme();
  return (
    <View style={styles.tabs}>
      {tabs.map(({ id, label }) => {
        const isSelected = id == selected;
        return (
          <Pressable
            key={id}
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected }}
            style={[
              styles.tab,
              isSelected
                ? { backgroundColor: secondary, borderColor: secondary }
                : { borderColor: onPrimary },
            ]}
            onPress={() => onSelect(id)}
          >
            <Text
              style={[
                styles.text,
                { color: isSelected ? onSecondary : onPrimary },
              ]}
            >
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  tabs: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tab: {
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 48,
    paddingHorizontal: 14,
  },
  text: { fontWeight: "600" },
});

export default Tabs;
