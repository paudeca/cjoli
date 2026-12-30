import { Pressable, StyleSheet } from "react-native";
import { t } from "./i18n";
import type { TeamInfo } from "./ranking";
import Star from "./Star";

interface FavoriteButtonProps {
  team: TeamInfo;
  saveMyTeam: (teamId?: number) => void;
}

const FavoriteButton = ({ team, saveMyTeam }: FavoriteButtonProps) => {
  // a position without a known team cannot be followed
  if (!team.id) return null;
  return (
    <Pressable
      accessibilityRole="togglebutton"
      accessibilityLabel={t("myTeamIs", { team: team.name })}
      accessibilityState={{ checked: !!team.isMine }}
      style={styles.button}
      onPress={() => saveMyTeam(team.isMine ? undefined : team.id)}
    >
      <Star
        isEmpty={!team.isMine}
        color={team.isMine ? undefined : "#6b7280"}
        size={24}
      />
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
});

export default FavoriteButton;
