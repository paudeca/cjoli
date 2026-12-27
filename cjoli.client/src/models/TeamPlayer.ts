import { MatchEvent } from "./MatchEvent";

// permanent player of a team
export interface TeamPlayer {
  id: number;
  playerId: number;
  name: string;
  number: number;
  // only when it is another one for the tourney
  tourneyNumber?: number | null;
  isAbsent: boolean;
  endDate?: string | null;
}

export interface Player {
  id: number;
  name: string;
  teams: string[];
}

export interface PlayerHistory {
  season?: string;
  startTime: string;
  players?: string;
  // by TeamPlayer id
  numbers: Record<number, number>;
  absents: number[];
  events: MatchEvent[];
}
