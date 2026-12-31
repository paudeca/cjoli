import { Scores } from "./Scores";
import { Team } from "./Team";
import { Tourney } from "./Tourney";

export interface Ranking {
  tourney: Tourney;
  scores: Scores;
  // the page of a team out of a tourney
  team?: Team;
  categories?: string[];
  seasons?: string[];
}
