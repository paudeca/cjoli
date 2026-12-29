import dayjs from "dayjs";
import type {
  EventPhase,
  IMatch,
  Match,
  Phase,
  Tourney,
} from "../../cjoli.client/src/models";
import type { GetTeam } from "./ranking";

export type DayItem =
  | { type: "match"; key: string; time: string; location?: string; match: Match }
  | { type: "event"; key: string; time: string; location?: string; event: EventPhase };

export interface Podium {
  first?: number;
  second?: number;
  third?: number;
}

const friendlyToMatch = (event: EventPhase) => {
  const datas = event.datas ? JSON.parse(event.datas) : {};
  return {
    isEvent: true,
    id: event.id,
    time: event.time,
    done: !!datas.done,
    positionIdA: event.positionIds[0],
    positionIdB: event.positionIds[1],
    // the scores are saved as text
    scoreA: Number(datas.scoreA ?? 0),
    scoreB: Number(datas.scoreB ?? 0),
  } as Match;
};

// matches and events of a phase by day (YYYY-MM-DD), sorted by time then rink
export const getDays = (phase: Phase) => {
  const items: DayItem[] = [
    ...phase.squads
      .flatMap((squad) => squad.matches)
      .map((match) => ({
        type: "match" as const,
        key: `match-${match.id}`,
        time: String(match.time),
        location: match.location,
        match,
      })),
    ...phase.events.map((event) => {
      const base = { key: `event-${event.id}`, time: String(event.time) };
      return event.eventType == "Friendly"
        ? { ...base, type: "match" as const, match: friendlyToMatch(event) }
        : { ...base, type: "event" as const, event };
    }),
  ];
  items.sort(
    (a, b) =>
      a.time.localeCompare(b.time) ||
      (a.location ?? "").localeCompare(b.location ?? ""),
  );
  const days = new Map<string, DayItem[]>();
  items.forEach((item) => {
    const day = dayjs(item.time).format("YYYY-MM-DD");
    days.set(day, [...(days.get(day) ?? []), item]);
  });
  return days;
};

export const isTeamMatch = (match: Match, getTeam: GetTeam) =>
  !!getTeam(match.positionIdA).isMine || !!getTeam(match.positionIdB).isMine;

// only the matches of my team, without the days it does not play
export const getTeamDays = (days: Map<string, DayItem[]>, getTeam: GetTeam) =>
  new Map(
    [...days]
      .map(([day, items]): [string, DayItem[]] => [
        day,
        items.filter((i) => i.type == "match" && isTeamMatch(i.match, getTeam)),
      ])
      .filter(([, items]) => items.length > 0),
  );

const getMatches = ({ phases }: Tourney) =>
  phases
    .flatMap((phase) => [...getDays(phase).values()].flat())
    .flatMap((item) => (item.type == "match" ? [item.match] : []))
    .sort((a, b) => String(a.time).localeCompare(String(b.time)));

export const getTeamMatches = (
  tourney: Tourney,
  teamId: number,
  getTeam: GetTeam,
) =>
  getMatches(tourney).filter((m) =>
    [m.positionIdA, m.positionIdB].some((id) => getTeam(id).id == teamId),
  );

// the last match with a result
export const getLastMatch = (tourney: Tourney, getTeam: GetTeam) =>
  getMatches(tourney)
    .filter((m) => m.done && isTeamMatch(m, getTeam))
    .at(-1);

// matches still to play, sorted by time. A match stays one hour after its start:
// it may be late or not scored yet, but a score never entered must not block the next one
export const getUpcomingMatches = (tourney: Tourney, now = dayjs()) =>
  getMatches(tourney).filter(
    (m) => !m.done && dayjs(m.time).isAfter(now.subtract(1, "hour")),
  );

// the times of the tourney are not reliable: some start after their first match
export const isMatchDay = (
  { phases }: Tourney,
  today = dayjs().format("YYYY-MM-DD"),
) => phases.some((phase) => getDays(phase).has(today));

// today, else the first day with a match
export const getDefaultDay = (
  days: Map<string, DayItem[]>,
  today = dayjs().format("YYYY-MM-DD"),
) => {
  const keys = [...days.keys()];
  return days.has(today)
    ? today
    : (keys.find((key) => days.get(key)!.some((i) => i.type == "match")) ??
        keys[0]);
};

// a match is live from the first line of its sheet to its final score
export const isLiveMatch = (match: Match) =>
  !match.done && !!match.matchEvents?.length;

export const getDisplayScore = (match: Match): IMatch => {
  if (!isLiveMatch(match)) return match;
  const countGoals = (team: "A" | "B") =>
    match.matchEvents!.filter((e) => e.type == "Goal" && e.team == team).length;
  return { ...match, scoreA: countGoals("A"), scoreB: countGoals("B") };
};

// "Reims 2 - 4 Lions", or the time of a match not started
export const getShareText = (match: Match, getTeam: GetTeam) => {
  const teamA = getTeam(match.positionIdA).name;
  const teamB = getTeam(match.positionIdB).name;
  if (!match.done && !isLiveMatch(match)) {
    const time = dayjs(match.time).format("DD/MM à HH:mm");
    return `${teamA} - ${teamB}, le ${time}`;
  }
  const { scoreA, scoreB } = getDisplayScore(match);
  const score = `${teamA} ${scoreA} - ${scoreB} ${teamB}`;
  return match.done ? score : `En cours : ${score}`;
};

export const getEventLabel = ({ eventType, name }: EventPhase) => {
  if (eventType == "Resurfacing") return "🚛 Surfaçage";
  return name || (eventType == "Lunch" ? "Repas" : "");
};

export const getPodium = ({ eventType, datas }: EventPhase): Podium =>
  eventType == "Competition" && datas ? JSON.parse(datas) : {};
