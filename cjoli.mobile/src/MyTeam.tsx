import dayjs from "dayjs";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { Tourney } from "../../cjoli.client/src/models";
import { getUpcomingMatches, isLiveMatch, isTeamMatch } from "./matches";
import { MatchCard } from "./MatchList";
import type { GetTeam, TeamInfo } from "./ranking";
import TeamName from "./TeamName";

const NextMatch = ({
  tourney,
  getTeam,
}: {
  tourney: Tourney;
  getTeam: GetTeam;
}) => {
  const upcoming = getUpcomingMatches(tourney);
  const match = upcoming.find((m) => isTeamMatch(m, getTeam));
  // the teams of the last phases are known late
  if (!match) {
    return upcoming.length > 0 ? (
      <Text style={styles.text}>Prochain match pas encore connu.</Text>
    ) : null;
  }
  const day = dayjs(match.time);
  const date = day.isSame(dayjs(), "day")
    ? "aujourd'hui"
    : day.format("dddd D MMMM");
  return (
    <>
      <Text accessibilityRole="header" style={styles.title}>
        {isLiveMatch(match) ? "Match en cours" : `Prochain match · ${date}`}
      </Text>
      <MatchCard
        match={match}
        squadName={
          tourney.phases
            .flatMap((phase) => phase.squads)
            .find((squad) => squad.id == match.squadId)?.name
        }
        getTeam={getTeam}
      />
    </>
  );
};

interface MyTeamProps {
  tourney: Tourney;
  myTeamId?: number;
  saveMyTeam: (teamId?: number) => void;
  getTeam: GetTeam;
  getTeamById: (teamId?: number) => TeamInfo | undefined;
}

const MyTeam = ({
  tourney,
  myTeamId,
  saveMyTeam,
  getTeam,
  getTeamById,
}: MyTeamProps) => {
  const [isOpen, setOpen] = useState(false);
  const onSelect = (teamId?: number) => {
    saveMyTeam(teamId);
    setOpen(false);
  };
  if (tourney.teams.length == 0) return null;

  return (
    <View style={{ gap: 8 }}>
      {myTeamId && !isOpen && <NextMatch tourney={tourney} getTeam={getTeam} />}
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: isOpen }}
        style={styles.button}
        onPress={() => setOpen(!isOpen)}
      >
        <Text style={styles.text}>
          {isOpen
            ? "Fermer"
            : myTeamId
              ? `⭐ ${getTeamById(myTeamId)?.name} · Changer`
              : "⭐ Choisir mon équipe"}
        </Text>
      </Pressable>
      {isOpen && (
        <View style={styles.card}>
          {[...tourney.teams]
            .sort((a, b) => a.name.localeCompare(b.name))
            .map(({ id }) => (
              <Pressable
                key={id}
                accessibilityRole="button"
                accessibilityState={{ selected: id == myTeamId }}
                style={styles.team}
                onPress={() => onSelect(id)}
              >
                <TeamName team={getTeamById(id)!} />
              </Pressable>
            ))}
          {myTeamId && (
            <Pressable
              accessibilityRole="button"
              style={styles.team}
              onPress={() => onSelect()}
            >
              <Text style={styles.remove}>Ne plus suivre d'équipe</Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  title: { color: "white", fontSize: 18, fontWeight: "bold" },
  text: { color: "white", fontWeight: "600" },
  button: {
    alignSelf: "flex-start",
    borderColor: "white",
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 48,
    paddingHorizontal: 14,
  },
  card: { backgroundColor: "white", borderRadius: 12, paddingHorizontal: 12 },
  team: { flexDirection: "row", alignItems: "center", minHeight: 48 },
  remove: { color: "#b91c1c", fontWeight: "bold" },
});

export default MyTeam;
