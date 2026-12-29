import dayjs from "dayjs";
import { describe, expect, it } from "vitest";
import { Tourney } from "../../../models";
import {
  formatDates,
  getCategories,
  getShortName,
  groupTourneys,
} from "../tourneys";

const create = (values: object) => values as Tourney;
const dates = (startTime: string, endTime: string) =>
  create({ startTime, endTime });

describe("tourneys", () => {
  it("groups them: live, to come, then by season", () => {
    const tourney = (uid: string, startTime: string, season?: string) => ({
      ...dates(startTime, dayjs(startTime).add(1, "day").format()),
      uid,
      season,
    });
    const { live, coming, seasons } = groupTourneys(
      [
        tourney("none", "2024-05-01"),
        tourney("old", "2025-01-01", "2024/2025"),
        tourney("far", "2027-01-01", "2026/2027"),
        tourney("live", "2026-05-10", "2025/2026"),
        tourney("recent", "2026-04-01", "2025/2026"),
        tourney("first", "2025-10-01", "2025/2026"),
        tourney("next", "2026-06-01", "2025/2026"),
      ] as Tourney[],
      dayjs("2026-05-10T10:00:00"),
    );
    const uids = (tourneys: Tourney[]) => tourneys.map((t) => t.uid);
    expect(uids(live)).toEqual(["live"]);
    expect(uids(coming)).toEqual(["next", "far"]);
    expect(seasons.map((s) => [s.season, uids(s.tourneys)])).toEqual([
      ["2025/2026", ["recent", "first"]],
      ["2024/2025", ["old"]],
      ["", ["none"]],
    ]);
  });

  it("does not repeat the category in the name", () => {
    const name = (name: string, category?: string) =>
      getShortName(create({ name, category }));
    expect(name("Cholet U11 2026", "U11")).toBe("Cholet 2026");
    expect(name("Orléans 2026 u11", "U11")).toBe("Orléans 2026");
    expect(name("U11", "U11")).toBe("U11");
    expect(name("NordCup 2026")).toBe("NordCup 2026");
  });

  it("shortens the dates", () => {
    // Intl uses thin spaces
    const format = (...args: Parameters<typeof formatDates>) =>
      formatDates(...args).replace(/\s/g, " ");
    const weekend = dates("2027-01-02T08:00:00", "2027-01-03T15:30:00");
    expect(format(weekend, "fr")).toBe("sam. 2 – dim. 3 janvier");
    expect(format(weekend, "fr", true)).toBe("2–3 janvier");
    const day = dates("2025-04-21T08:00:00", "2025-04-21T18:00:00");
    expect(format(day, "fr", true)).toBe("21 avril");
    const months = dates("2026-05-30T08:00:00", "2026-06-01T18:00:00");
    expect(format(months, "fr", true)).toBe("30 mai – 1 juin");
  });

  it("lists each category once, the youngest first", () => {
    const categories = ["U11", "U9", undefined, "U11", ""];
    expect(
      getCategories(categories.map((category) => create({ category }))),
    ).toEqual(["U9", "U11"]);
  });
});
