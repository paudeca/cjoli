import dayjs from "dayjs";
import type {
  Match,
  MatchEvent,
  MatchEventType,
  Tourney,
} from "../../cjoli.client/src/models";
import { t } from "./i18n.ts";
import type { GetTeam } from "./ranking";

export const EVENT_ICONS: Record<MatchEventType, string> = {
  Start: "▶️",
  Goal: "🏒",
  Penalty: "🟥",
  Note: "📝",
};

export const LABELS: Record<MatchEventType, string> = {
  Start: t("start"),
  Goal: t("goal"),
  Penalty: t("penalty"),
  Note: t("note"),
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

// who wears each number in a tourney, same rules as getRoster on the web
const getRoster = (
  { teams, startTime }: Tourney,
  teamId: number | undefined,
) => {
  const team = teams.find((t) => t.id == teamId);
  // declared for the tourney only, one player by line: "9 Dupont"
  const declared = (team?.datas?.players ?? "")
    .split("\n")
    .map((line) => line.trim().match(/^#?(\d+)[\s.:;,-]*(.*)$/))
    .flatMap((line) =>
      line ? [{ number: Number(line[1]), name: line[2] }] : [],
    );
  const day = dayjs(startTime).format("YYYY-MM-DD");
  const permanent = (team?.roster ?? [])
    .filter((p) => !p.isAbsent && (!p.endDate || p.endDate >= day))
    // same number: the one of the tourney first, then the first player to leave
    .sort(
      (a, b) =>
        Number(b.tourneyNumber != null) - Number(a.tourneyNumber != null) ||
        (a.endDate ?? "9999").localeCompare(b.endDate ?? "9999"),
    )
    .map((p) => ({ number: p.tourneyNumber ?? p.number, name: p.name }));
  const names = new Map<number, string>();
  [...declared, ...permanent].forEach(({ number, name }) => {
    if (!names.has(number)) names.set(number, name);
  });
  return names;
};

export const getPlayerName = (
  tourney: Tourney,
  teamId: number | undefined,
  number: number,
) => getRoster(tourney, teamId).get(number);

// the known players, and the numbers found only in the match sheets
export const getPlayerStats = (
  tourney: Tourney,
  teamId: number,
  getTeam: GetTeam,
) => {
  const newPlayer = (number: number, name = "") => ({
    number,
    name,
    goals: 0,
    assists: 0,
    points: 0,
    penalties: 0,
  });
  const stats = new Map(
    [...getRoster(tourney, teamId)].map(([number, name]) => [
      number,
      newPlayer(number, name),
    ]),
  );
  const add = (
    key: "goals" | "assists" | "penalties",
    number?: number | null,
  ) => {
    if (number == null) return;
    const player = stats.get(number) ?? newPlayer(number);
    player[key]++;
    player.points = player.goals + player.assists;
    stats.set(number, player);
  };
  tourney.phases
    .flatMap((phase) => phase.squads)
    .flatMap((squad) => squad.matches)
    .forEach((match) =>
      (match.matchEvents ?? [])
        .filter((e) => e.team && getTeam(getPositionId(match, e)).id == teamId)
        .forEach((event) => {
          if (event.type == "Goal") {
            add("goals", event.player);
            add("assists", event.assist1);
            add("assists", event.assist2);
          }
          if (event.type == "Penalty") add("penalties", event.player);
        }),
    );
  return [...stats.values()].sort(
    (a, b) => b.points - a.points || b.goals - a.goals || a.number - b.number,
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
  return [
    getPlayer(event.player),
    assists && t("passes", { players: assists }),
    event.text,
  ]
    .filter(Boolean)
    .join(" · ");
};
