export type MatchEventType = "Start" | "Goal" | "Penalty" | "Note";

export interface MatchEvent {
  id: number;
  type: MatchEventType;
  team?: "A" | "B";
  minute: number;
  player?: number;
  assist1?: number;
  assist2?: number;
  duration?: number;
  text?: string;
}
