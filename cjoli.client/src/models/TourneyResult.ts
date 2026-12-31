// the result of a team in one tourney
export interface TourneyResult {
  // only once it is won
  place?: number;
  total: number;
  game: number;
  win: number;
  neutral: number;
  loss: number;
}
