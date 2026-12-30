import { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import type { Match, MatchEvent, Tourney } from "../../cjoli.client/src/models";
import EventForm from "./EventForm";
import { t } from "./i18n";
import { getEventTitle } from "./matchSheet";
import type { TeamInfo } from "./ranking";
import { useScoring } from "./useScoring";

interface EventActionsProps {
  tourney: Tourney;
  match: Match;
  event: MatchEvent;
  team?: TeamInfo;
}

// for the admins: changes or removes a line of the sheet
const EventActions = ({ tourney, match, event, team }: EventActionsProps) => {
  const [isEdited, setIsEdited] = useState(false);
  const { isRunning, error, saveEvent, removeEvent } = useScoring(
    tourney.uid,
    match,
  );
  const title = `${getEventTitle(event)}, ${t("minutes", { count: event.minute })}`;

  const renderLink = (label: string, onPress: () => void) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label} : ${title}`}
      disabled={isRunning}
      style={styles.link}
      onPress={onPress}
    >
      <Text style={styles.linkText}>{label}</Text>
    </Pressable>
  );
  return (
    <>
      {isEdited ? (
        <EventForm
          tourney={tourney}
          event={event}
          team={team}
          isRunning={isRunning}
          onSave={async (edited) => {
            if (await saveEvent(edited)) setIsEdited(false);
          }}
          onCancel={() => setIsEdited(false)}
        />
      ) : (
        <View style={styles.actions}>
          {event.type != "Start" &&
            renderLink(t("edit"), () => setIsEdited(true))}
          {renderLink(t("remove"), () =>
            Alert.alert(t("removeEvent"), title, [
              { text: t("cancel"), style: "cancel" },
              {
                text: t("remove"),
                style: "destructive",
                onPress: () => removeEvent(event.id),
              },
            ]),
          )}
        </View>
      )}
      {!!error && (
        <Text accessibilityLiveRegion="polite" style={styles.error}>
          {error}
        </Text>
      )}
    </>
  );
};

const styles = StyleSheet.create({
  actions: { flexDirection: "row", gap: 24, justifyContent: "center" },
  link: { justifyContent: "center", minHeight: 48 },
  linkText: { fontWeight: "600", textDecorationLine: "underline" },
  error: { color: "#b91c1c", fontWeight: "600" },
});

export default EventActions;
