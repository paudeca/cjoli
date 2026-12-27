// score given by a team, not validated yet
export interface ScoreEntry {
  source: "TeamA" | "TeamB";
  scoreA: number;
  scoreB: number;
  time: string;
}

export interface ShareLink {
  id: number;
  token: string;
  // none: scoring table
  teamId?: number | null;
}

// what the links of the visitor allow
export interface ShareRights {
  uid: string;
  isTable: boolean;
  teamIds: number[];
}
