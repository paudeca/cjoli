import { useRef, type ComponentRef } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Star from "./Star";
import { useTheme } from "./ThemeContext";

interface TabsProps<T> {
  tabs: { id: T; label: string; hasStar?: boolean }[];
  selected: T;
  onSelect: (id: T) => void;
}

// same look as on the website: one line, which scrolls when it is too long
const Tabs = <T extends string | number>({
  tabs,
  selected,
  onSelect,
}: TabsProps<T>) => {
  const { secondary, onSecondary, star } = useTheme();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  if (tabs.length == 0) return null;
  return (
    <View style={styles.box}>
      <ScrollView
        ref={scroll}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tabs}
      >
        {tabs.map(({ id, label, hasStar }) => {
          const isSelected = id == selected;
          const color = isSelected ? onSecondary : star;
          return (
            <Pressable
              key={id}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              style={[styles.tab, isSelected && { backgroundColor: secondary }]}
              // the selected day can be out of the screen
              onLayout={({ nativeEvent: { layout } }) =>
                isSelected &&
                scroll.current?.scrollTo({ x: layout.x - 48, animated: false })
              }
              onPress={() => onSelect(id)}
            >
              {hasStar && <Star color={color} />}
              <Text style={[styles.text, { color }]}>{label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  box: { backgroundColor: "white", borderRadius: 28, overflow: "hidden" },
  tabs: { flexGrow: 1, gap: 4, padding: 4 },
  tab: {
    alignItems: "center",
    borderRadius: 24,
    flexDirection: "row",
    flexGrow: 1,
    gap: 4,
    justifyContent: "center",
    minHeight: 48,
    paddingHorizontal: 16,
  },
  text: { fontWeight: "600" },
});

export default Tabs;
