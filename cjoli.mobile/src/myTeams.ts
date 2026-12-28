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

// a tourney follows one team
export const getMyTeamId = (ids: number[], tourneyTeamIds: number[]) =>
  ids.find((id) => tourneyTeamIds.includes(id));

// without a team, stops following every team of the tourney
export const chooseTeam = (
  ids: number[],
  tourneyTeamIds: number[],
  teamId?: number,
) =>
  teamId
    ? [teamId, ...ids.filter((id) => id != teamId)]
    : ids.filter((id) => !tourneyTeamIds.includes(id));
