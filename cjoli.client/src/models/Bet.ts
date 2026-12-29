import { BetScore } from "./BetScore";
import { User } from "./User";

export interface Bet {
  scores: BetScore[];
  users: User[];
}
