import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Alert, StyleSheet, Text, View } from "react-native";
import type {
  Match,
  MatchEventType,
  Ranking,
} from "../../cjoli.client/src/models";
import EventForm from "./EventForm";
import { t } from "./i18n";
import MainButton from "./MainButton";
import { isLiveMatch } from "./matches";
import { EVENT_ICONS, getSheetLoss } from "./matchSheet";
import MoveMatch from "./MoveMatch";
import { saveConfig } from "./player";
import type { GetTeam } from "./ranking";
import ScoreForm from "./ScoreForm";
import ScoreProposal from "./ScoreProposal";
import { SIDES, type EventDraft, type Side } from "./scoring";
import TeamName from "./TeamName";
import { useTheme } from "./ThemeContext";
import { useRights, useScoring } from "./useScoring";
import { useSimulation } from "./useSimulation";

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
  const { isRunning, error, run, saveScore, saveEvent, move, reopen, clear } =
    useScoring(tourney.uid, match);
  const { stop } = useSimulation(tourney.uid);
  const [form, setForm] = useState<"score" | "move" | EventDraft>();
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

  const clearLabel = t(match.done ? "clearAll" : "clearSheet");
  const renderActions = () => (
    <>
      <Text accessibilityRole="header" style={styles.title}>
        {t("scoring")}
      </Text>
      <ScoreProposal
        match={match}
        teams={teams}
        isRunning={isRunning}
        onSave={saveScore}
      />
      {!match.done && !isLiveMatch(match) && (
        <MainButton
          label={`${EVENT_ICONS.Start} ${t("startMatch")}`}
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
                    label={`${EVENT_ICONS.Goal} ${t("goal")}`}
                    accessibilityLabel={t("goalOf", { team: teams[side].name })}
                    onPress={() => add("Goal", side)}
                  />
                </View>
                <View style={styles.button}>
                  <MainButton
                    label={`${EVENT_ICONS.Penalty} ${t("penalty")}`}
                    accessibilityLabel={t("penaltyOf", {
                      team: teams[side].name,
                    })}
                    isOutline
                    onPress={() => add("Penalty", side)}
                  />
                </View>
              </View>
            </View>
          ))}
          <MainButton
            label={`${EVENT_ICONS.Note} ${t("note")}`}
            isOutline
            onPress={() => add("Note")}
          />
        </>
      )}
      {match.done ? (
        <MainButton
          label={t("reopenMatch")}
          isOutline
          isDisabled={isRunning}
          onPress={() =>
            Alert.alert(t("reopenConfirm"), t("reopenHelp"), [
              { text: t("cancel"), style: "cancel" },
              { text: t("reopen"), style: "destructive", onPress: reopen },
            ])
          }
        />
      ) : (
        <MainButton
          label={t("enterFinalScore")}
          onPress={() => setForm("score")}
        />
      )}
      {!match.done && !isLiveMatch(match) && !tourney.tournify && (
        <MainButton
          label={t("moveMatch")}
          isOutline
          onPress={() => setForm("move")}
        />
      )}
      {!!match.matchEvents?.length && (
        <MainButton
          label={clearLabel}
          isOutline
          isDisabled={isRunning}
          onPress={() =>
            Alert.alert(clearLabel, getSheetLoss(match, !!tourney.tournify), [
              { text: t("cancel"), style: "cancel" },
              { text: t("clear"), style: "destructive", onPress: clear },
            ])
          }
        />
      )}
    </>
  );

  const renderContent = () => {
    if (!canScore) {
      return (
        <>
          <Text>{t("inSimulation")}</Text>
          <MainButton
            label={t("stopSimulation")}
            isDisabled={isRunning}
            onPress={() =>
              run(async () => {
                stop();
                if (!config?.useCustomEstimate) return;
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
    if (form == "move") {
      return (
        <MoveMatch
          tourney={tourney}
          match={match}
          isRunning={isRunning}
          onSave={async (values) => closeIf(await move(values))}
          onCancel={close}
        />
      );
    }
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
