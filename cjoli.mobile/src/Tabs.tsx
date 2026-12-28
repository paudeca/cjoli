import { Pressable, StyleSheet, Text, View } from "react-native";

interface TabsProps<T> {
  tabs: { id: T; label: string }[];
  selected: T;
  onSelect: (id: T) => void;
}

const Tabs = <T extends string | number>({
  tabs,
  selected,
  onSelect,
}: TabsProps<T>) => (
  <View style={styles.tabs}>
    {tabs.map(({ id, label }) => (
      <Pressable
        key={id}
        accessibilityRole="button"
        accessibilityState={{ selected: id == selected }}
        style={[styles.tab, id == selected && styles.selected]}
        onPress={() => onSelect(id)}
      >
        <Text style={styles.text}>{label}</Text>
      </Pressable>
    ))}
  </View>
);

const styles = StyleSheet.create({
  tabs: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tab: {
    borderColor: "white",
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 48,
    paddingHorizontal: 14,
  },
  selected: { backgroundColor: "#952721", borderColor: "#952721" },
  text: { color: "white", fontWeight: "600" },
});

export default Tabs;
