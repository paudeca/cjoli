import {
  EventPhase,
  Match,
  Phase,
  Position,
  Rank,
  Squad,
  Team,
  Tourney,
} from "../../models";

interface PhaseSquad {
  phase: Phase;
  squad: Squad;
}

const changePhase = (
  tourney: Tourney,
  phaseId: number,
  change: (phase: Phase) => Phase,
) => ({
  ...tourney,
  phases: tourney.phases.map((p) => (p.id == phaseId ? change(p) : p)),
});

const changeSquad = (
  tourney: Tourney,
  { phase, squad }: PhaseSquad,
  change: (squad: Squad) => Squad,
) =>
  changePhase(tourney, phase.id, (p) => ({
    ...p,
    squads: p.squads.map((s) => (s.id == squad.id ? change(s) : s)),
  }));

// save: changes what is in the form, which may not be saved yet
export const useAddSetting = (
  save: (change: (tourney: Tourney) => Tourney) => Promise<boolean>,
) => ({
  addTeam: (team: Partial<Team>) =>
    save((t) => ({ ...t, teams: [...t.teams, team as Team] })),
  addPhase: (phase: Phase) =>
    save((t) => ({ ...t, phases: [...t.phases, phase] })),
  addRank: (rank: Rank) =>
    save((t) => ({
      ...t,
      ranks: [...t.ranks, { ...rank, order: t.ranks.length + 1 }],
    })),
  addSquad: (squad: Squad, phase: Phase) =>
    save((t) =>
      changePhase(t, phase.id, (p) => ({ ...p, squads: [...p.squads, squad] })),
    ),
  addEvent: (event: EventPhase, phase: Phase) =>
    save((t) =>
      changePhase(t, phase.id, (p) => ({ ...p, events: [...p.events, event] })),
    ),
  addPosition: (position: Position, parent: PhaseSquad) =>
    save((t) =>
      changeSquad(t, parent, (s) => ({
        ...s,
        positions: [...s.positions, position],
      })),
    ),
  addMatch: (match: Match, parent: PhaseSquad) =>
    save((t) =>
      changeSquad(t, parent, (s) => ({ ...s, matches: [...s.matches, match] })),
    ),
});
