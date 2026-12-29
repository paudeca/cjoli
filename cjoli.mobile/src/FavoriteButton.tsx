import { Pressable, StyleSheet, Text } from "react-native";
import type { TeamInfo } from "./ranking";
import { useTheme } from "./ThemeContext";

interface FavoriteButtonProps {
  team: TeamInfo;
  saveMyTeam: (teamId?: number) => void;
}

const FavoriteButton = ({ team, saveMyTeam }: FavoriteButtonProps) => {
  const { star } = useTheme();
  // a position without a known team cannot be followed
  if (!team.id) return null;
  return (
    <Pressable
      accessibilityRole="togglebutton"
      accessibilityLabel={`Mon équipe : ${team.name}`}
      accessibilityState={{ checked: !!team.isMine }}
      style={styles.button}
      onPress={() => saveMyTeam(team.isMine ? undefined : team.id)}
    >
      <Text style={[styles.star, { color: team.isMine ? star : "#6b7280" }]}>
        {team.isMine ? "★" : "☆"}
      </Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    height: 44,
    justifyContent: "center",
    width: 40,
  },
  star: { fontSize: 24, lineHeight: 30 },
});

export default FavoriteButton;
