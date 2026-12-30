import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { Ranking } from "../../cjoli.client/src/models";
import { disconnect, getConfig, saveTeam, type Player } from "./player";
import TeamPicker from "./TeamPicker";
import { useTheme } from "./ThemeContext";

interface PlayerCardProps {
  ranking: Ranking;
  player: Player;
}

// who plays, for which team, and the code to keep
const PlayerCard = ({ ranking, player }: PlayerCardProps) => {
  const { card } = useTheme();
  const client = useQueryClient();
  const { id, uid } = ranking.tourney;
  const [hasFailed, setHasFailed] = useState(false);
  const queryKey = [uid, "config", player.id];
  const { data: config, isSuccess } = useQuery({
    queryKey,
    queryFn: () => getConfig(id),
  });

  const changeTeam = async (teamId: number) => {
    try {
      await saveTeam(uid, id, teamId, config);
      setHasFailed(false);
      await client.invalidateQueries({ queryKey });
    } catch {
      setHasFailed(true);
    }
  };

  return (
    <View style={[styles.card, card]}>
      <View style={styles.head}>
        <Text accessibilityRole="header" style={styles.title}>
          {player.login}
        </Text>
        <Pressable
          accessibilityRole="button"
          style={styles.link}
          onPress={disconnect}
        >
          <Text style={styles.linkText}>Déconnexion</Text>
        </Pressable>
      </View>
      {isSuccess && (
        <TeamPicker
          ranking={ranking}
          teamId={config?.favoriteTeamId}
          onSelect={changeTeam}
        />
      )}
      {hasFailed && (
        <Text accessibilityLiveRegion="polite" style={styles.error}>
          Équipe non enregistrée, réessayez
        </Text>
      )}
      {!!player.code && (
        <Text style={styles.help}>
          Votre code <Text style={styles.code}>{player.code}</Text>
          {"\n"}Gardez-le : avec votre pseudo, il permet de retrouver vos points
          sur le site ou un autre téléphone
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: { backgroundColor: "white", borderRadius: 12, gap: 8, padding: 12 },
  head: { alignItems: "center", flexDirection: "row", gap: 8 },
  title: { flex: 1, fontSize: 18, fontWeight: "bold" },
  link: { justifyContent: "center", minHeight: 48 },
  linkText: { fontWeight: "600", textDecorationLine: "underline" },
  help: { color: "#4b5563" },
  code: { color: "black", fontSize: 18, fontWeight: "bold", letterSpacing: 2 },
  error: { color: "#b91c1c", fontWeight: "600" },
});

export default PlayerCard;
