import dayjs from "dayjs";
import { useState } from "react";
import { Alert, Pressable, Share, StyleSheet, Text, View } from "react-native";
import type { Ranking, ShareLink } from "../../cjoli.client/src/models";
import { SITE } from "./api";
import { t } from "./i18n";
import MainButton from "./MainButton";
import { call, getPath } from "./player";
import { createGetTeamById } from "./ranking";
import TeamName from "./TeamName";
import { useTheme } from "./ThemeContext";
import { useRights } from "./useScoring";

// for the admins: the links which open the scores to somebody without account
const ShareLinks = ({ ranking }: { ranking: Ranking }) => {
  const { tourney } = ranking;
  const { uid, name } = tourney;
  const { card } = useTheme();
  const { isAdmin } = useRights(tourney);
  const [isOpen, setIsOpen] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  // refused by the server
  const isOver = dayjs(tourney.endTime).isBefore(dayjs(), "day");
  if (!isAdmin || !!tourney.tournify || isOver) return null;

  const getTeamById = createGetTeamById(ranking);
  // without team: all the matches
  const share = async (team?: { id: number; name: string }) => {
    setIsRunning(true);
    try {
      const path = `${getPath(uid)}/links`;
      const find = (links: ShareLink[]) =>
        links.find((l) => (l.teamId ?? undefined) == team?.id);
      // asked each time: a new link stops the one already sent
      const link =
        find(JSON.parse(await call(path))) ??
        find(
          JSON.parse(await call(team ? `${path}?teamId=${team.id}` : path, {})),
        );
      if (!link) throw new Error("No link");
      const text = team
        ? t("linkOfTeam", { team: team.name, tourney: name })
        : t("linkOfTable", { tourney: name });
      const page = team ? `${uid}/team/${team.id}` : `${uid}/`;
      await Share.share({
        message: `${text}\n${SITE}/${page}#link=${link.token}`,
      });
    } catch {
      Alert.alert(t("linkError"), t("checkConnection"));
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <View style={[styles.card, card]}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: isOpen }}
        style={styles.line}
        onPress={() => setIsOpen(!isOpen)}
      >
        <Text style={styles.title}>🔗 {t("scoreLinks")}</Text>
        <Text>{isOpen ? "▴" : "▾"}</Text>
      </Pressable>
      {isOpen && (
        <>
          <Text style={styles.help}>{t("scoreLinksHelp")}</Text>
          <View style={styles.line}>
            <Text style={styles.table}>{t("scoringTable")}</Text>
            <MainButton
              label={t("share")}
              accessibilityLabel={`${t("share")} : ${t("scoringTable")}`}
              isDisabled={isRunning}
              onPress={() => share()}
            />
          </View>
          {tourney.teams.map(({ id }) => {
            const team = getTeamById(id)!;
            return (
              <View key={id} style={styles.line}>
                <TeamName team={team} hideStar />
                <MainButton
                  label={t("share")}
                  accessibilityLabel={`${t("share")} : ${team.name}`}
                  isOutline
                  isDisabled={isRunning}
                  onPress={() => share({ id, name: team.name })}
                />
              </View>
            );
          })}
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: { backgroundColor: "white", borderRadius: 12, gap: 8, padding: 12 },
  line: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    minHeight: 48,
  },
  title: { flex: 1, fontSize: 16, fontWeight: "600" },
  table: { flex: 1, fontWeight: "600" },
  help: { color: "#4b5563" },
});

export default ShareLinks;
