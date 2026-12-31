import dayjs from "dayjs";
import type {
  EventPhase,
  IMatch,
  Match,
  Phase,
  Tourney,
} from "../../cjoli.client/src/models";
import { t } from "./i18n.ts";
import type { GetTeam } from "./ranking";

export type DayItem =
  | {
      type: "match";
      key: string;
      time: string;
      location?: string;
      match: Match;
    }
  | {
      type: "event";
      key: string;
      time: string;
      location?: string;
      event: EventPhase;
    };

export interface Podium {
  first?: number;
  second?: number;
  third?: number;
}

export const friendlyToMatch = (event: EventPhase) => {
  const datas = event.datas ? JSON.parse(event.datas) : {};
  return {
    isEvent: true,
    event,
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
const isUpcoming = (match: Match, now: dayjs.Dayjs) =>
  !match.done && dayjs(match.time).isAfter(now.subtract(1, "hour"));

export const getUpcomingMatches = (tourney: Tourney, now = dayjs()) =>
  getMatches(tourney).filter((m) => isUpcoming(m, now));

// the phase of the match being played, else of the next one, else of the last one
export const getCurrentPhase = ({ phases }: Tourney, now = dayjs()) => {
  const matches = phases
    .flatMap((phase) =>
      phase.squads.flatMap((s) => s.matches.map((match) => ({ phase, match }))),
    )
    .sort((a, b) => String(a.match.time).localeCompare(String(b.match.time)));
  const current =
    matches.find(({ match }) => isLiveMatch(match)) ??
    matches.find(({ match }) => isUpcoming(match, now)) ??
    matches.at(-1);
  return current?.phase ?? phases[0];
};

// during the day, the finished matches and the events before the last of them
// can be hidden, to see first the match being played
export const splitDone = (
  day: string | undefined,
  items: DayItem[],
  today = dayjs().format("YYYY-MM-DD"),
) => {
  const isDone = (item: DayItem) => item.type == "match" && item.match.done;
  const lastDone = items.filter(isDone).at(-1);
  if (
    day != today ||
    !lastDone ||
    !items.some((item) => item.type == "match" && !item.match.done)
  ) {
    return { count: 0, visible: items };
  }
  return {
    count: items.filter(isDone).length,
    visible: items.filter((item) =>
      item.type == "match" ? !item.match.done : item.time >= lastDone.time,
    ),
  };
};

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
    const time = dayjs(match.time).format(t("shareTimeFormat"));
    return t("shareNext", { teamA, teamB, time });
  }
  const { scoreA, scoreB } = getDisplayScore(match);
  const score = `${teamA} ${scoreA} - ${scoreB} ${teamB}`;
  return match.done ? score : t("shareLive", { score });
};

// when the score alone does not tell why a team wins
export const getWinnerNote = (match: Match, getTeam: GetTeam) => {
  if (!match.done) return undefined;
  const nameA = getTeam(match.positionIdA).name;
  const nameB = getTeam(match.positionIdB).name;
  if (match.forfeitA || match.forfeitB) {
    return t("forfeitNote", { team: match.forfeitA ? nameA : nameB });
  }
  if (match.scoreA != match.scoreB || (!match.winnerA && !match.winnerB)) {
    return undefined;
  }
  return t("shootoutNote", { team: match.winnerA ? nameA : nameB });
};

// the teams gave different scores: equal, the server makes them final
export const hasDispute = (match: Match) => match.scoreEntries?.length == 2;

// in minutes, when the tourney does not give it
const DEFAULT_DURATION = 60;
// in minutes: Tournify gives the score a little after the match
const TOURNIFY_DELAY = 20;

const isDone = (event: EventPhase) =>
  !!event.datas && !!JSON.parse(event.datas).done;

// same rules as useScoresToDo on the web: the matches without score for an admin,
// and the friendly matches and contests without result
export const getLateResults = (
  tourney: Tourney,
  canScore: boolean,
  now = dayjs(),
) => {
  const getEnd = (time: string | Date) =>
    dayjs(time).add(tourney.matchDuration || DEFAULT_DURATION, "minute");
  // not those forgotten in an old tourney
  const isExpected = (time: string | Date, delay = 0) => {
    const end = getEnd(time).add(delay, "minute");
    return end.isBefore(now) && end.isAfter(now.subtract(7, "day"));
  };
  const isMissing = (match: Match) => {
    if (match.done || match.isEvent) return false;
    if (tourney.tournify) {
      return (
        !!match.teamIdA &&
        !!match.teamIdB &&
        isExpected(match.time, TOURNIFY_DELAY)
      );
    }
    return (
      hasDispute(match) ||
      // the others will be validated without anybody
      (!match.scoreValidationTime &&
        (!!match.scoreEntries?.length || getEnd(match.time).isBefore(now)))
    );
  };
  return {
    matches: canScore
      ? getMatches(tourney)
          .filter(isMissing)
          .sort((a, b) => Number(hasDispute(b)) - Number(hasDispute(a)))
      : [],
    events: tourney.phases
      .flatMap((phase) => phase.events)
      .filter(
        (event) =>
          ["Friendly", "Competition"].includes(event.eventType) &&
          !isDone(event) &&
          isExpected(event.time),
      ),
  };
};

export const getEventLabel = ({ eventType, name }: EventPhase) => {
  if (eventType == "Resurfacing") return t("resurfacing");
  return name || (eventType == "Lunch" ? t("lunch") : "");
};

export const getPodium = ({ eventType, datas }: EventPhase): Podium =>
  eventType == "Competition" && datas ? JSON.parse(datas) : {};
