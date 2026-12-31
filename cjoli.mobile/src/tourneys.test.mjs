import assert from "node:assert/strict";
import { test } from "node:test";
import dayjs from "dayjs";
import "dayjs/locale/fr.js";
import {
  findHost,
  findHostLogo,
  formatDates,
  getCategories,
  getManagedTourneys,
  getShortName,
  groupTourneys,
} from "./tourneys.ts";

dayjs.locale("fr");

const tourney = (uid, startTime, endTime, season) => ({
  uid,
  startTime,
  endTime,
  season,
});

test("groups the tourneys, the closest first", () => {
  const groups = groupTourneys(
    [
      tourney("none", "2024-01-01T08:00:00", "2024-01-02T18:00:00"),
      tourney("old", "2025-01-01T08:00:00", "2025-01-02T18:00:00", "2024/2025"),
      tourney("far", "2027-01-01T08:00:00", "2027-01-02T18:00:00"),
      tourney("live", "2026-05-09T08:00:00", "2026-05-10T18:00:00"),
      tourney(
        "recent",
        "2026-04-01T08:00:00",
        "2026-04-02T18:00:00",
        "2025/2026",
      ),
      tourney("next", "2026-06-01T08:00:00", "2026-06-02T18:00:00"),
    ],
    dayjs("2026-05-10T10:00:00"),
  );
  assert.deepEqual(
    groups.map((g) => [g.title, g.data.map((t) => t.uid)]),
    [
      ["", ["live"]],
      ["À venir", ["next", "far"]],
      ["Saison 2025/2026", ["recent"]],
      ["Saison 2024/2025", ["old"]],
      ["Autres tournois", ["none"]],
    ],
  );
});

test("gives the rights on the tourneys to come, and shows the old ones", () => {
  const tourneys = [
    { id: 1, ...tourney("next", "2027-02-06", "2027-02-07") },
    { id: 2, ...tourney("today", "2027-01-02", "2027-01-03") },
    { id: 3, ...tourney("old", "2026-01-03", "2026-01-04") },
    { id: 4, ...tourney("older", "2025-01-03", "2025-01-04") },
  ];
  const managed = getManagedTourneys(tourneys, [4], dayjs("2027-01-03T20:00"));
  assert.deepEqual(
    managed.map(({ id }) => id),
    [4, 2, 1],
  );
});

test("lists each category once, the youngest first", () => {
  const categories = ["U11", "U9", undefined, "U11", ""];
  assert.deepEqual(
    getCategories(categories.map((category) => ({ category }))),
    ["U9", "U11"],
  );
});

test("does not repeat the category in the name", () => {
  const name = (name, category) => getShortName({ name, category });
  assert.equal(name("Cholet U11 2026", "U11"), "Cholet 2026");
  assert.equal(name("U11", "U11"), "U11");
  assert.equal(name("NordCup 2026", null), "NordCup 2026");
});

test("finds the logo of the host club", () => {
  const teams = [
    { id: 1, name: "Cholet Noir" },
    { id: 2, name: "Cholet", logo: "cholet" },
    { id: 3, name: "Orléans", fullName: "", logo: "orleans" },
    { id: 4, name: "La Roche-sur-Yon", fullName: "Hogly", logo: "roche" },
  ];
  const logo = (uid, name, hostTeamId) =>
    findHostLogo({ uid, name, hostTeamId }, teams);
  assert.equal(logo("cholet2027", "Cholet 2027 U11"), "cholet");
  assert.equal(logo("orleans26", "Petits Renards"), "orleans");
  assert.equal(logo("cup27", "La Roche sur Yon 2027"), "roche");
  assert.equal(logo("hogly2025", "Champ'Yon Cup 2025"), "roche");
  assert.equal(logo("nordcup26", "NordCup 2026", 2), "cholet");
  assert.equal(logo("orleans26", "Orléans 2026", 1), "orleans");
  assert.equal(logo("choletais26", "Choletais 2026"), undefined);
  assert.equal(findHostLogo({ uid: "cholet2027", name: "Cholet" }), undefined);
  // the colors come from the club of the logo
  const nordcup = { uid: "nordcup26", name: "NordCup 2026", hostTeamId: 2 };
  assert.equal(findHost(nordcup, teams), teams[1]);
});

test("shortens the dates", () => {
  const weekend = tourney("", "2027-01-02T08:00:00", "2027-01-03T15:30:00");
  assert.equal(formatDates(weekend), "sam. 2 – dim. 3 janvier");
  assert.equal(formatDates(weekend, true), "2–3 janvier");
  const day = tourney("", "2025-04-21T08:00:00", "2025-04-21T18:00:00");
  assert.equal(formatDates(day, true), "21 avril");
  const months = tourney("", "2026-05-30T08:00:00", "2026-06-01T18:00:00");
  assert.equal(formatDates(months, true), "30 mai – 1 juin");
});

test("hides the empty groups", () => {
  assert.deepEqual(groupTourneys([]), []);
});
