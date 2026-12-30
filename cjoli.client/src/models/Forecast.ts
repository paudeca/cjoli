export interface Forecast {
  matchId: number;
  scoreA: number;
  scoreB: number;
}

// the forecast of anybody, once the match has started
export interface MatchForecast {
  userId: number;
  login: string;
  scoreA: number;
  scoreB: number;
  betScore: number;
}
