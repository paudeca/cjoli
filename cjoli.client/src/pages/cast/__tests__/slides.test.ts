import dayjs from "dayjs";
import { describe, expect, it } from "vitest";
import {
  createMatch,
  createPhase,
  createSquad,
} from "../../../__tests__/testUtils";
import { Match, MatchEvent } from "../../../models";
import {
  getActivePhases,
  getNow,
  getPages,
  getResults,
  hasMatches,
} from "../slides";

const now = dayjs("2026-05-10T12:00:00");
const match = (id: number, minutes: number, more: Partial<Match> = {}) => ({
  ...createMatch({ id, time: now.add(minutes, "minute").toDate() }),
  ...more,
});
const live = { matchEvents: [{ type: "Start" } as unknown as MatchEvent] };
const ids = (matches: Match[]) => matches.map((m) => m.id);

describe("getNow", () => {
  const get = (...matches: Match[]) => {
    const { current, next } = getNow(matches, now);
    return [ids(current), ids(next)];
  };

  it("gives the match being played and the three next ones", () => {
    expect(
      get(
        match(6, 100),
        match(1, -40, { done: true }),
        match(2, -10),
        match(3, 10),
        match(4, 30),
        match(5, 50),
      ),
    ).toEqual([[2], [3, 4, 5]]);
  });

  it("replaces a match never scored by the one after it", () => {
    expect(get(match(1, -30), match(2, -5))).toEqual([[2], []]);
    expect(get(match(1, -90))).toEqual([[], []]);
  });

  it("shows no match between the end of one and the next one", () => {
    expect(get(match(1, -20, { done: true }), match(2, 5))).toEqual([[], [2]]);
  });

  it("follows the sheet, for a match early or late", () => {
    expect(get(match(1, 5, live), match(2, 30))).toEqual([[1], [2]]);
    expect(get(match(1, -80, live), match(2, -5))).toEqual([[1], []]);
  });

  it("gives one match by rink", () => {
    expect(
      get(
        match(1, -10, { location: "A" }),
        match(2, -10, { location: "B" }),
        match(3, 10, { location: "A" }),
      ),
    ).toEqual([[1, 2], [3]]);
  });
});

describe("the other slides", () => {
  it("gives the last results first", () => {
    const matches = [1, 2, 3, 4, 5, 6, 7, 8].map((id) =>
      match(id, id, { done: id < 8 }),
    );
    expect(ids(getResults(matches))).toEqual([7, 6, 5, 4, 3, 2]);
  });

  it("gives the phases being played", () => {
    const phase = (id: number, ...done: boolean[]) =>
      createPhase({
        id,
        squads: [
          createSquad({
            id,
            matches: done.map((d, i) => match(i, i, { done: d })),
          }),
        ],
      });
    const get = (...phases: ReturnType<typeof phase>[]) =>
      getActivePhases(phases).map((p) => p.id);
    expect(get(phase(1, true), phase(2, true, false))).toEqual([2]);
    expect(get(phase(1, true), phase(2, false))).toEqual([1]);
    expect(get(phase(1, false), phase(2, false))).toEqual([1]);
    expect(get()).toEqual([]);
  });

  it("gives the matches instead of an empty ranking", () => {
    const get = (...done: boolean[]) =>
      hasMatches(
        createSquad({
          id: 1,
          matches: done.map((d, i) => match(i, i, { done: d })),
        }),
      );
    expect(get(true)).toBe(true);
    expect(get(false, false)).toBe(true);
    expect(get(true, false)).toBe(false);
    expect(get(...Array(7).fill(false))).toBe(false);
    expect(get()).toBe(false);
  });

  it("cuts a long list in screens of about the same size", () => {
    const sizes = (count: number) =>
      getPages(Array(count).fill(0), 8).map((p) => p.length);
    expect(sizes(0)).toEqual([]);
    expect(sizes(8)).toEqual([8]);
    expect(sizes(9)).toEqual([5, 4]);
    expect(sizes(20)).toEqual([7, 7, 6]);
  });
});
