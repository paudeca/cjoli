import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Alert, StyleSheet, Text, View } from "react-native";
import type {
  Match,
  MatchEventType,
  Ranking,
} from "../../cjoli.client/src/models";
import EventForm from "./EventForm";
import MainButton from "./MainButton";
import { isLiveMatch } from "./matches";
import { EVENT_ICONS } from "./matchSheet";
import { saveConfig } from "./player";
import type { GetTeam } from "./ranking";
import ScoreForm from "./ScoreForm";
import { SIDES, type EventDraft, type Side } from "./scoring";
import TeamName from "./TeamName";
import { useTheme } from "./ThemeContext";
import { useRights, useScoring } from "./useScoring";

interface ScoringCardProps {
  ranking: Ranking;
  match: Match;
  getTeam: GetTeam;
}

// for the admins: the score and the sheet of a match
const ScoringCard = ({ ranking, match, getTeam }: ScoringCardProps) => {
  const { card } = useTheme();
  const client = useQueryClient();
  const { tourney } = ranking;
  const { isAdmin, canScore, config } = useRights(tourney);
  const { isRunning, error, run, saveScore, saveEvent, reopen } = useScoring(
    tourney.uid,
    match,
  );
  const [form, setForm] = useState<"score" | EventDraft>();
  if (!isAdmin) return null;

  const teams = {
    A: getTeam(match.positionIdA),
    B: getTeam(match.positionIdB),
  };
  const close = () => setForm(undefined);
  const closeIf = (isSaved: boolean) => isSaved && close();
  const add = (type: MatchEventType, team?: Side) =>
    setForm({
      type,
      team,
      // the events are sorted by minute
      minute: match.matchEvents?.at(-1)?.minute ?? 0,
    });

  const renderActions = () => (
    <>
      <Text accessibilityRole="header" style={styles.title}>
        Saisie du match
      </Text>
      {!match.done && !isLiveMatch(match) && (
        <MainButton
          label={`${EVENT_ICONS.Start} Démarrer le match`}
          isDisabled={isRunning}
          onPress={() => saveEvent({ type: "Start", minute: 0 })}
        />
      )}
      {/* Tournify can give the final score before the sheet is complete */}
      {(!match.done || !!tourney.tournify) && (
        <>
          {SIDES.map((side) => (
            <View key={side} style={styles.team}>
              <View style={styles.line}>
                <TeamName team={teams[side]} hideStar />
              </View>
              <View style={styles.line}>
                <View style={styles.button}>
                  <MainButton
                    label={`${EVENT_ICONS.Goal} But`}
                    accessibilityLabel={`But ${teams[side].name}`}
                    onPress={() => add("Goal", side)}
                  />
                </View>
                <View style={styles.button}>
                  <MainButton
                    label={`${EVENT_ICONS.Penalty} Pénalité`}
                    accessibilityLabel={`Pénalité ${teams[side].name}`}
                    isOutline
                    onPress={() => add("Penalty", side)}
                  />
                </View>
              </View>
            </View>
          ))}
          <MainButton
            label={`${EVENT_ICONS.Note} Note`}
            isOutline
            onPress={() => add("Note")}
          />
        </>
      )}
      {match.done ? (
        <MainButton
          label="Rouvrir le match"
          isOutline
          isDisabled={isRunning}
          onPress={() =>
            Alert.alert(
              "Rouvrir le match ?",
              "Le score final est effacé, la feuille de match est gardée.",
              [
                { text: "Annuler", style: "cancel" },
                { text: "Rouvrir", style: "destructive", onPress: reopen },
              ],
            )
          }
        />
      ) : (
        <MainButton
          label="Saisir le score final"
          onPress={() => setForm("score")}
        />
      )}
    </>
  );

  const renderContent = () => {
    if (!canScore) {
      return (
        <>
          <Text>
            Vous êtes en simulation : coupez-la pour saisir les vrais scores.
          </Text>
          <MainButton
            label="Couper la simulation"
            isDisabled={isRunning}
            onPress={() =>
              run(async () => {
                await saveConfig(tourney.uid, {
                  ...config,
                  useCustomEstimate: false,
                });
                await client.invalidateQueries({ queryKey: ["user"] });
              })
            }
          />
        </>
      );
    }
    if (!form) return renderActions();
    return form == "score" ? (
      <ScoreForm
        match={match}
        config={tourney.config}
        teams={teams}
        isRunning={isRunning}
        onSave={async (...args) => closeIf(await saveScore(...args))}
        onCancel={close}
      />
    ) : (
      <EventForm
        tourney={tourney}
        event={form}
        team={form.team && teams[form.team]}
        isRunning={isRunning}
        onSave={async (event) => closeIf(await saveEvent(event))}
        onCancel={close}
      />
    );
  };

  return (
    <View style={[styles.card, card]}>
      {renderContent()}
      {!!error && (
        <Text accessibilityLiveRegion="polite" style={styles.error}>
          {error}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: { backgroundColor: "white", borderRadius: 12, gap: 12, padding: 12 },
  title: { fontSize: 18, fontWeight: "bold" },
  team: { gap: 8 },
  line: { alignItems: "center", flexDirection: "row", gap: 8 },
  button: { flex: 1 },
  error: { color: "#b91c1c", fontWeight: "600" },
});

export default ScoringCard;
