import { Image, StyleSheet, Text, View } from "react-native";
import { URL } from "./api";
import type { TeamInfo } from "./ranking";
import Star from "./Star";

interface TeamNameProps {
  team: TeamInfo;
  hideStar?: boolean;
  isBig?: boolean;
}

const TeamName = ({ team, hideStar, isBig }: TeamNameProps) => (
  <View style={styles.team}>
    {team.logos.map((logo, i) => (
      <Image
        key={i}
        source={{ uri: logo.startsWith("/") ? URL + logo : logo }}
        style={styles.logo}
        resizeMode="contain"
      />
    ))}
    {team.isMine && !hideStar && <Star label="Mon équipe" />}
    <Text style={[styles.name, team.isMine && styles.mine, isBig && styles.big]}>
      {team.name}
    </Text>
  </View>
);

const styles = StyleSheet.create({
  team: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8 },
  logo: { width: 28, height: 28 },
  name: { flexShrink: 1 },
  mine: { fontWeight: "bold" },
  big: { fontSize: 20, fontWeight: "bold" },
});

export default TeamName;
