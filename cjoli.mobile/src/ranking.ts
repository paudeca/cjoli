import dayjs from "dayjs";
import type {
  IMatch,
  Match,
  MatchType,
  Phase,
  Ranking,
  Score,
  Squad,
  Tourney,
} from "../../cjoli.client/src/models";
import { formatDecimal, t } from "./i18n.ts";
import { toSimulated } from "./simulation.ts";

export interface TeamInfo {
  id?: number;
  name: string;
  logos: string[];
  isMine?: boolean;
}

export type GetTeam = (
  positionId?: number,
  defaultName?: string | null,
) => TeamInfo;

// same names and logos as TeamName on the web
export const createGetTeamById = ({ tourney }: Ranking, myTeamId?: number) => {
  const teams = new Map(tourney.teams.map((t) => [t.id, t]));
  return (teamId?: number): TeamInfo | undefined => {
    const team = teams.get(teamId ?? 0);
    if (!team) return undefined;
    const { name, logo } = team.datas ?? {};
    // Cholet tourneys rename the team, the others add a suffix (color, flag)
    const fullName = !name
      ? team.name
      : tourney.uid.startsWith("cholet")
        ? name
        : `${team.name} ${name}`;
    const logos =
      tourney.uid == "cholet2026" ? [logo || team.logo] : [team.logo, logo];
    return {
      id: team.id,
      name: fullName,
      logos: logos.filter((l) => !!l) as string[],
      isMine: team.id == myTeamId,
    };
  };
};

export const createGetTeam = (ranking: Ranking, myTeamId?: number): GetTeam => {
  const getTeamById = createGetTeamById(ranking, myTeamId);
  const positions = new Map(
    ranking.tourney.phases
      .flatMap((phase) => phase.squads)
      .flatMap((squad) => squad.positions)
      .map((p) => [p.id, p]),
  );
  return (positionId, defaultName) => {
    const position = positions.get(positionId ?? 0);
    return (
      getTeamById(position?.teamId) ?? {
        name: defaultName || position?.name || "-",
        logos: [],
      }
    );
  };
};

export const getSquads = (phase: Phase) =>
  [...phase.squads].sort((a, b) => a.order - b.order);

export const getScores = (
  { scores }: Ranking,
  phase: Phase,
  squad?: Squad,
): Score[] =>
  (squad
    ? scores.scoreSquads.find((s) => s.squadId == squad.id)?.scores
    : scores.scorePhases[phase.id]) ?? [];

// same blocks as the web
const getRounds = (matches: Match[]) => {
  const sorted = [...matches].sort((a, b) => a.matchOrder - b.matchOrder);
  return (["Quarter", "Semi", "Final"] as MatchType[]).map((type) =>
    sorted.filter((m) => m.matchType == type),
  );
};

// one block by group of 4 places: the first one leads to the title, the next one
// to the places of the teams which lost in quarter.
// Each side of a block has its quarters, then the semi they lead to
export const getBlocks = (matches: Match[]) => {
  const [quarters, semis, finals] = getRounds(matches);
  const count = Math.max(
    Math.ceil(quarters.length / 4),
    Math.ceil(semis.length / 2),
    Math.ceil(finals.length / 2),
  );
  return Array.from({ length: count }, (_, i) => ({
    sides: [0, 1]
      .map((side) => ({
        quarters: quarters.slice(4 * i + 2 * side, 4 * i + 2 * side + 2),
        semi: semis.at(2 * i + side),
      }))
      .filter(({ quarters, semi }) => quarters.length > 0 || semi),
    finals: finals.slice(2 * i, 2 * i + 2),
  }));
};

export const getAllSquads = ({ phases }: Tourney) =>
  phases.flatMap((phase) => phase.squads);

// the score alone does not tell who wins
export const isShootout = (match: IMatch) =>
  match.scoreA == match.scoreB && (match.winnerA || match.winnerB);

// same places as getPlace on the web: the match which gives each one, and the
// team once it is won
export const getFinalRanks = (
  { tourney, scores }: Ranking,
  now = dayjs(),
  isSimulation = false,
) => {
  const squads = getAllSquads(tourney);
  // in a past tourney, a match never scored does not hide the places
  const isOver = now.isAfter(tourney.endTime, "day");
  return tourney.ranks.map((rank) => {
    const squad = squads.find((s) => s.id == rank.squadId);
    const score = scores.scoreSquads.find((s) => s.squadId == rank.squadId)
      ?.scores[rank.value - 1];
    const matches = (squad?.matches ?? []).map((m) =>
      isSimulation ? toSimulated(m) : m,
    );

    if (squad?.type == "Bracket") {
      // each final gives two places: 1 and 2, then 3 and 4...
      const match = matches
        .filter((m) => m.matchType == "Final")
        .sort((a, b) => a.matchOrder - b.matchOrder)
        .at(Math.floor((rank.value - 1) / 2));
      const place = { ...rank, match, isFinal: rank.order <= 2 };
      if (!match?.done) return { ...place, positionId: undefined };
      const result = getResult(match, true);
      // a draw without a winner: the choice of the server
      if (result == "draw") return { ...place, positionId: score?.positionId };
      const isA = (result == "win") == (rank.value % 2 == 1);
      return {
        ...place,
        positionId: isA ? match.positionIdA : match.positionIdB,
      };
    }

    const match = [...matches]
      .sort((a, b) => String(a.time).localeCompare(String(b.time)))
      .at(-1);
    const isKnown = !!score?.game && (isOver || matches.every((m) => m.done));
    return {
      ...rank,
      match,
      isFinal: rank.order <= 2 && matches.length == 1,
      positionId: isKnown ? score.positionId : undefined,
    };
  });
};

// the rank of a team in the group of the match, else in the last one it played
export const getGroupRank = (
  { tourney, scores }: Ranking,
  teamId: number,
  squadId: number,
) => {
  const ranks = getAllSquads(tourney)
    .filter((squad) => squad.type == "Ranking")
    .flatMap((squad) => {
      const score = scores.scoreSquads
        .find((s) => s.squadId == squad.id)
        ?.scores.find((s) => s.teamId == teamId);
      return score?.game ? [{ squad, rank: score.rank }] : [];
    });
  return ranks.find(({ squad }) => squad.id == squadId) ?? ranks.at(-1);
};

// what both teams did before a match, and the forecast: [team A, label, team B]
export const getComparison = (
  ranking: Ranking,
  match: Match,
  getTeam: GetTeam,
): [string, string, string][] => {
  const ids = [match.positionIdA, match.positionIdB].map(
    (id) => getTeam(id).id,
  );
  if (!ids[0] || !ids[1]) return [];
  const [a, b] = ids.map((teamId) => {
    const group = getGroupRank(ranking, teamId!, match.squadId);
    const score = ranking.scores.scoreTeams[teamId!];
    const place = group && t("place", { count: group.rank });
    return {
      hasPlayed: !!score?.game,
      rank: group ? `${place} · ${group.squad.name}` : "-",
      win: String(score?.win ?? 0),
      neutral: String(score?.neutral ?? 0),
      loss: String(score?.loss ?? 0),
    };
  });
  const rows: [string, string, string][] =
    a.hasPlayed || b.hasPlayed
      ? [
          [a.rank, t("ranking"), b.rank],
          [a.win, t("statWin"), b.win],
          [a.neutral, t("statDraw"), b.neutral],
          [a.loss, t("statLoss"), b.loss],
        ]
      : [];
  if (match.estimate) {
    const { scoreA, scoreB } = match.estimate;
    rows.push([String(scoreA), t("forecast"), String(scoreB)]);
  }
  return rows;
};

export const getResult = (match: IMatch, isA: boolean) => {
  if (match.forfeitA || match.forfeitB) {
    return match.forfeitA == isA ? "loss" : "win";
  }
  const diff = isA ? match.scoreA - match.scoreB : match.scoreB - match.scoreA;
  if (diff > 0 || (isA ? match.winnerA : match.winnerB)) return "win";
  return diff == 0 && !match.winnerA && !match.winnerB ? "draw" : "loss";
};

export const getStats = (
  tourney?: Tourney,
): { key: keyof Score; label: string; info: string }[] => [
  { key: "game", label: t("gameShort"), info: t("statGame") },
  { key: "win", label: t("winShort"), info: t("statWin") },
  { key: "neutral", label: t("drawShort"), info: t("statDraw") },
  { key: "loss", label: t("lossShort"), info: t("statLoss") },
  { key: "goalFor", label: t("goalForShort"), info: t("statGoalFor") },
  {
    key: "goalAgainst",
    label: t("goalAgainstShort"),
    info: t("statGoalAgainst"),
  },
  { key: "shutOut", label: t("shutOutShort"), info: t("statShutOut") },
  ...(tourney?.config?.hasPenalty
    ? [
        {
          key: "penalty" as const,
          label: t("penaltyShort"),
          info: t("statPenalty"),
        },
      ]
    : []),
  { key: "goalDiff", label: "+/-", info: t("statGoalDiff") },
];

// one line by team, the others on demand
export const COMPACT_STATS: (keyof Score)[] = [
  "game",
  "win",
  "neutral",
  "loss",
];

export const getRecord = ({ win, neutral, loss }: Score) =>
  [
    t("wins", { count: win }),
    t("draws", { count: neutral }),
    t("losses", { count: loss }),
  ].join(", ");

// the statistics of a team: its values by match and its rank among the teams
export const getTeamStats = (tourney: Tourney | undefined, score: Score) =>
  getStats(tourney).map(({ key, info }) => {
    const value = Number(score[key]);
    // the first one is 0
    const rank = score.ranks?.[key]?.rank;
    const isCount = ["win", "neutral", "loss", "shutOut"].includes(key);
    // zero is only a result when fewer is better
    const hasRank =
      value != 0 || ["loss", "goalAgainst", "goalDiff"].includes(key);
    return {
      key,
      info,
      value,
      ratio:
        key == "game" || score.game == 0
          ? ""
          : isCount
            ? `${Math.round((value / score.game) * 100)} %`
            : t("perMatch", {
                value: formatDecimal((value / score.game).toFixed(1)),
              }),
      rank:
        rank === undefined || score.game == 0 || !hasRank
          ? ""
          : `${["🥇 ", "🥈 ", "🥉 "][rank] ?? ""}${t("place", { count: rank + 1 })}`,
    };
  });
