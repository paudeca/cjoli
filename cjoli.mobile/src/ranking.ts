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
export const createGetTeamById = (
  { tourney }: Ranking,
  myTeamId?: number,
) => {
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

// one list of matches by round, the final is the last one
export const getRounds = (squad: Squad) => {
  const matches = [...squad.matches].sort(
    (a, b) => a.matchOrder - b.matchOrder,
  );
  return (["Quarter", "Semi", "Final"] as MatchType[])
    .map((type) => matches.filter((m) => m.matchType == type))
    .filter((round) => round.length > 0);
};

// final ranking, once every match is done
export const getFinalRanks = ({ tourney, scores }: Ranking) => {
  const matches: Match[] = tourney.phases
    .flatMap((phase) => phase.squads)
    .flatMap((squad) => squad.matches);
  if (matches.length == 0 || !matches.every((m) => m.done)) return [];
  return tourney.ranks.map((rank) => ({
    ...rank,
    positionId: scores.scoreSquads.find((s) => s.squadId == rank.squadId)
      ?.scores[rank.value - 1]?.positionId,
  }));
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
  tourney: Tourney,
): { key: keyof Score; label: string; info: string }[] => [
  { key: "game", label: "PJ", info: "Matchs joués" },
  { key: "win", label: "V", info: "Victoires" },
  { key: "neutral", label: "N", info: "Matchs nuls" },
  { key: "loss", label: "D", info: "Défaites" },
  { key: "goalFor", label: "BP", info: "Buts marqués" },
  { key: "goalAgainst", label: "BC", info: "Buts encaissés" },
  { key: "shutOut", label: "BL", info: "Blanchissages" },
  ...(tourney.config?.hasPenalty
    ? [{ key: "penalty" as const, label: "P", info: "Pénalités" }]
    : []),
  { key: "goalDiff", label: "+/-", info: "Différence de buts" },
];

const formatNumber = (value: number) => value.toFixed(1).replace(".", ",");

// the statistics of a team: its values by match and its rank among the teams
export const getTeamStats = (tourney: Tourney, score: Score) =>
  getStats(tourney).map(({ key, info }) => {
    const value = Number(score[key]);
    // the first one is 0
    const rank = score.ranks?.[key]?.rank;
    const isCount = ["win", "neutral", "loss", "shutOut"].includes(key);
    return {
      key,
      info,
      value,
      ratio:
        key == "game" || score.game == 0
          ? ""
          : isCount
            ? `${Math.round((value / score.game) * 100)} %`
            : `${formatNumber(value / score.game)} / match`,
      rank:
        rank === undefined || score.game == 0
          ? ""
          : (["🥇 1er", "🥈 2e", "🥉 3e"][rank] ?? `${rank + 1}e`),
    };
  });
