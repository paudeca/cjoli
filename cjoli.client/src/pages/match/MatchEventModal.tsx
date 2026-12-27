import { useTranslation } from "react-i18next";
import CJoliModal, { Field } from "../../components/CJoliModal";
import { useCJoli } from "../../hooks/useCJoli";
import { useToast } from "../../hooks/useToast";
import useUid from "../../hooks/useUid";
import { Match, MatchEvent } from "../../models";
import * as cjoliService from "../../services/cjoliService";
import { parsePlayers } from "./matchSheet";

// the fields give text, and "" when they are empty
const toNumber = (value?: number | string) =>
  value === undefined || value === null || value === ""
    ? undefined
    : Number(value);

interface MatchEventModalProps {
  match: Match;
  event: Partial<MatchEvent>;
  title: string;
}

const MatchEventModal = ({ match, event, title }: MatchEventModalProps) => {
  const { findTeam, loadRanking, tourney } = useCJoli();
  const { showToast } = useToast();
  const uid = useUid();
  const { t } = useTranslation();
  const { type, team } = event;
  const matchDuration = tourney?.matchDuration;
  // typed like the clock of the rink, which counts down; saved from 0
  // works both ways, negative in overtime
  const toClock = (minute: number) =>
    matchDuration ? matchDuration - minute : minute;

  const players = parsePlayers(
    findTeam({
      positionId: team == "A" ? match.positionIdA : match.positionIdB,
    })?.datas?.players,
  );

  const playerField = (
    id: "player" | "assist1" | "assist2",
    label: string,
  ): Field<MatchEvent> => ({
    id,
    label,
    type: "number",
    options: players.map(({ number, name }) => ({
      label: `${number} ${name}`,
      value: number,
    })),
  });

  const text: Field<MatchEvent> = {
    id: "text",
    label:
      type == "Note"
        ? t("matchSheet.note", "Note")
        : t("matchSheet.reason", "Reason"),
    type: "text",
    required: type == "Note",
  };
  const fields: Field<MatchEvent>[] = [
    {
      id: "minute",
      label: matchDuration
        ? t("matchSheet.remaining", "Minutes remaining")
        : t("matchSheet.minute", "Minute"),
      max: matchDuration || undefined,
      type: "number",
      required: true,
      autoFocus: true,
    },
  ];
  if (type == "Goal") {
    fields.push(
      playerField("player", t("matchSheet.scorer", "Scorer (number)")),
      playerField("assist1", t("matchSheet.assist1", "Assist 1 (number)")),
      playerField("assist2", t("matchSheet.assist2", "Assist 2 (number)")),
    );
  }
  if (type == "Penalty") {
    // no duration: the youth penalties have none
    fields.push(
      playerField("player", t("matchSheet.player", "Player (number)")),
      text,
    );
  }
  if (type == "Note") {
    fields.push(text);
  }

  const onSubmit = async (data: MatchEvent) => {
    try {
      loadRanking(
        await cjoliService.saveMatchEvent(uid, match.id, {
          ...data,
          id: event.id ?? 0,
          minute: toClock(Number(data.minute)),
          player: toNumber(data.player),
          assist1: toNumber(data.assist1),
          assist2: toNumber(data.assist2),
          duration: toNumber(data.duration),
          text: data.text || undefined,
        }),
      );
      return true;
    } catch {
      // the modal stays opened with what was typed
      showToast(
        "danger",
        t("matchSheet.error", "Not saved, check the connection and try again"),
      );
      return false;
    }
  };

  return (
    <CJoliModal<MatchEvent>
      id="matchEvent"
      title={title}
      fields={fields}
      onSubmit={onSubmit}
      values={{ ...event, minute: toClock(event.minute ?? 0) }}
    />
  );
};

export default MatchEventModal;
