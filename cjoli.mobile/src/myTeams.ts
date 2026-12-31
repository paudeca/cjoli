// The followed teams, the last chosen first. There can be several: a club joins
// some tourneys under another name (Wasquehal plays Cholet as Les Crosses du Nord).
// The id of a team is the same in every tourney.

export const parseTeamIds = (text: string): number[] => {
  try {
    const ids = JSON.parse(text);
    return Array.isArray(ids) ? ids.filter((id) => typeof id == "number") : [];
  } catch {
    return [];
  }
};

export const REMINDERS = [0, 20, 45] as const;
export interface Alerts {
  // minutes before a match, 0: none
  reminder: (typeof REMINDERS)[number];
  goals: boolean;
}

export const parseAlerts = (text: string): Alerts => {
  try {
    const { reminder, goals } = JSON.parse(text);
    return {
      reminder: REMINDERS.find((minutes) => minutes === reminder) ?? 20,
      goals: goals === true,
    };
  } catch {
    return { reminder: 20, goals: false };
  }
};

// of the notifications sent by the server. French has the names of the first versions of the app
export const getTopics = (ids: number[], language: string, alerts?: Alerts) =>
  [
    "team",
    ...(alerts?.reminder ? [`soon${alerts.reminder}`] : []),
    ...(alerts?.goals ? ["goals"] : []),
  ].flatMap((topic) =>
    ids.map((id) => `${topic}-${id}${language == "fr" ? "" : `-${language}`}`),
  );

export const parseTopics = (text: string) => text.split("\n").filter(Boolean);

// a tourney follows one team
export const getMyTeamId = (ids: number[], tourneyTeamIds: number[]) =>
  ids.find((id) => tourneyTeamIds.includes(id));

// replaces the followed teams of the tourney, else the phone is still notified for the old one
export const chooseTeam = (
  ids: number[],
  tourneyTeamIds: number[],
  teamId?: number,
) => [
  ...(teamId ? [teamId] : []),
  ...ids.filter((id) => !tourneyTeamIds.includes(id)),
];
