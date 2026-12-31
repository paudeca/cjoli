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

// of the notifications sent by the server. French has the names of the first versions of the app
export const getTopics = (ids: number[], language: string) =>
  ids.map((id) => `team-${id}${language == "fr" ? "" : `-${language}`}`);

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
