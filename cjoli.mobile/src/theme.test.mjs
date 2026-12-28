import assert from "node:assert/strict";
import { test } from "node:test";
import { getTheme } from "./theme.ts";

const colors = (team) => {
  const { primary, onPrimary, secondary, onSecondary } = getTheme(team);
  return [primary, onPrimary, secondary, onSecondary];
};

test("the theme has the colors of the team, with a readable text", () => {
  assert.deepEqual(
    colors({ primaryColor: "#ffffff", secondaryColor: "#db0612" }),
    ["#ffffff", "black", "#db0612", "white"],
  );
  assert.deepEqual(
    colors({ primaryColor: "#2b2937f2", secondaryColor: "#f9d600" }),
    ["#2b2937", "white", "#f9d600", "black"],
  );
});

test("the star is readable on a white card", () => {
  const star = (primaryColor, secondaryColor) =>
    getTheme({ primaryColor, secondaryColor }).star;
  assert.equal(star("#ffffff", "#db0612"), "#db0612");
  assert.equal(star("#001841", "#f5a000"), "#001841");
  assert.equal(star("#ffffff", "#f5a000"), "black");
});

test("the theme prefers the colors set for the tourney", () => {
  const team = { primaryColor: "#111111", datas: { primaryColor: "#222222" } };
  assert.equal(getTheme(team).primary, "#222222");
});

test("the theme keeps the default colors without a valid color", () => {
  const defaults = ["#202644", "white", "#952721", "white"];
  assert.deepEqual(colors(), defaults);
  assert.deepEqual(colors({ primaryColor: "red", secondaryColor: "" }), defaults);
});
