export interface TriedScore {
  scoreA: number;
  scoreB: number;
}
// by match
export type Tries = Record<number, TriedScore>;

// until the tab is closed, like the simulation
const getKey = (uid: string) => `triedScores-${uid}`;

export const getTries = (uid: string): Tries =>
  JSON.parse(sessionStorage.getItem(getKey(uid)) ?? "{}");

export const setTries = (uid: string, tries: Tries) =>
  sessionStorage.setItem(getKey(uid), JSON.stringify(tries));
