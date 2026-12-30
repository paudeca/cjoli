import { BetScore } from "./BetScore";
import { User } from "./User";

// average points of the 3 best players
export interface BetTeam {
  teamId: number;
  score: number;
  players: number;
}

export interface Bet {
  scores: BetScore[];
  users: User[];
  teams: BetTeam[];
}
