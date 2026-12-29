import dayjs from "dayjs";
import type {
  Match,
  MatchEvent,
  MatchEventType,
  Tourney,
} from "../../cjoli.client/src/models";
import type { GetTeam } from "./ranking";

export const EVENT_ICONS: Record<MatchEventType, string> = {
  Start: "▶️",
  Goal: "🏒",
  Penalty: "🟥",
  Note: "📝",
};

const LABELS: Record<MatchEventType, string> = {
  Start: "Début du match",
  Goal: "But",
  Penalty: "Pénalité",
  Note: "Note",
};

// the last event first during the match, then in the order of the match.
// Each goal gives the score, unless the sheet of a finished match is not complete
export const getTimeline = (match: Match) => {
  const events = match.matchEvents ?? [];
  const countGoals = (team: "A" | "B") =>
    events.filter((e) => e.type == "Goal" && e.team == team).length;
  const hasScore =
    !match.done ||
    (countGoals("A") == match.scoreA && countGoals("B") == match.scoreB);
  let scoreA = 0;
  let scoreB = 0;
  const lines = events.map((event) => {
    if (event.type != "Goal") return { event };
    if (event.team == "A") scoreA++;
    else scoreB++;
    return { event, score: hasScore ? `${scoreA} – ${scoreB}` : undefined };
  });
  return match.done ? lines : lines.reverse();
};

const getPositionId = (match: Match, { team }: MatchEvent) =>
  team == "A" ? match.positionIdA : match.positionIdB;

export const getEventTitle = ({ type }: MatchEvent) => LABELS[type];

// for the screen readers, which do not see the side of the team
export const getEventTeam = (
  match: Match,
  event: MatchEvent,
  getTeam: GetTeam,
) => (event.team ? getTeam(getPositionId(match, event)).name : "");

// who wears a number in a tourney, same rules as getRoster on the web
export const getPlayerName = (
  { teams, startTime }: Tourney,
  teamId: number | undefined,
  number: number,
) => {
  const team = teams.find((t) => t.id == teamId);
  // declared for the tourney only, one player by line: "9 Dupont"
  const declared = (team?.datas?.players ?? "")
    .split("\n")
    .map((line) => line.trim().match(/^#?(\d+)[\s.:;,-]*(.*)$/))
    .find((line) => line && Number(line[1]) == number);
  if (declared) return declared[2];
  const day = dayjs(startTime).format("YYYY-MM-DD");
  return (
    (team?.roster ?? [])
      .filter(
        (p) =>
          !p.isAbsent &&
          (!p.endDate || p.endDate >= day) &&
          (p.tourneyNumber ?? p.number) == number,
      )
      // same number: the one of the tourney first, then the first player to leave
      .sort(
        (a, b) =>
          Number(b.tourneyNumber != null) - Number(a.tourneyNumber != null) ||
          (a.endDate ?? "9999").localeCompare(b.endDate ?? "9999"),
      )[0]?.name
  );
};

export const getEventDetails = (
  tourney: Tourney,
  match: Match,
  event: MatchEvent,
  getTeam: GetTeam,
) => {
  const teamId = getTeam(getPositionId(match, event)).id;
  const getPlayer = (number?: number | null) =>
    number == null
      ? undefined
      : `#${number} ${getPlayerName(tourney, teamId, number) ?? ""}`.trim();
  const assists = [event.assist1, event.assist2]
    .map(getPlayer)
    .filter(Boolean)
    .join(", ");
  return [getPlayer(event.player), assists && `Passes ${assists}`, event.text]
    .filter(Boolean)
    .join(" · ");
};
