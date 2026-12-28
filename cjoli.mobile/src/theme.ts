import type { Team } from "../../cjoli.client/src/models";

// the colors of the website without a favorite team
const PRIMARY = "#202644";
const SECONDARY = "#952721";

// #rrggbb, without the transparency; the colors are typed by hand
const parseColor = (color: string | undefined, defaultColor: string) =>
  color?.match(/^#[0-9a-f]{6}/i)?.[0] ?? defaultColor;

// the text to read on a color: black on white or yellow, else white
const getTextColor = (color: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 140 ? "black" : "white";
};

export const getTheme = (team?: Team) => {
  const primary = parseColor(
    team?.datas?.primaryColor ?? team?.primaryColor,
    PRIMARY,
  );
  const secondary = parseColor(
    team?.datas?.secondaryColor ?? team?.secondaryColor,
    SECONDARY,
  );
  const isDark = (color: string) => getTextColor(color) == "white";
  return {
    primary,
    secondary,
    onPrimary: getTextColor(primary),
    onSecondary: getTextColor(secondary),
    // readable on a white card
    star: [secondary, primary].find(isDark) ?? "black",
    // white cards stay visible on a white background
    card: { borderColor: secondary, borderWidth: 2 },
  };
};
