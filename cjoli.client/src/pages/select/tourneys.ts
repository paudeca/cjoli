import dayjs from "dayjs";
import { Team, Tourney } from "../../models";

// the display time of a tourney which is not ready, like Tourney.HiddenTime of the server
export const HIDDEN_TIME = "9999-12-31T00:00:00";
export const isHidden = ({ displayTime }: Tourney) =>
  `${displayTime ?? ""}`.startsWith("9999");

// "Cholet U11 – été" gives "choletu11ete": the address of the tourney
export const createUid = (name: string) =>
  name
    .normalize("NFD")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

// the whole address or only its end
export const getTournifyLink = (link?: string) =>
  link?.trim().split(/[?#]/)[0].split("/").filter(Boolean).at(-1);

// U9 before U11
export const getCategories = (tourneys: Tourney[]) =>
  [...new Set(tourneys.map((t) => t.category).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, undefined, { numeric: true }),
  );

// the category is shown next to the name
export const getShortName = ({ name, category }: Tourney) =>
  name
    .split(/\s+/)
    .filter((word) => word.toLowerCase() != category?.toLowerCase())
    .join(" ") || name;

// "Orléans-2026" gives " orleans 2026 ", to compare whole words
const toWords = (text: string) =>
  ` ${text} `
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ");

// the club chosen in the settings, or the one in the name of the tourney or in its address:
// "angers2025" for "P'tits Ducs 2025"
export const findHost = (
  { name, uid, hostTeamId }: Tourney,
  teams: Team[] = [],
) => {
  const host = teams.find((team) => team.id == hostTeamId);
  if (host?.logo) {
    return host;
  }
  const words = toWords(`${uid.replace(/\d.*/, "")} ${name}`);
  return teams.find(
    (team) =>
      team.logo &&
      [team.name, team.fullName].some(
        (club) => club && words.includes(toWords(club)),
      ),
  );
};

export const findHostLogo = (tourney: Tourney, teams?: Team[]) =>
  findHost(tourney, teams)?.logo;

// "sat. 2 – sun. 3 January", one day only once
export const formatDates = (
  { startTime, endTime }: Tourney,
  lang?: string,
  isShort?: boolean,
) =>
  new Intl.DateTimeFormat(lang, {
    weekday: isShort ? undefined : "short",
    day: "numeric",
    month: "long",
  }).formatRange(
    dayjs(startTime).toDate(),
    // some browsers refuse an end typed before the start
    dayjs(endTime).isBefore(startTime)
      ? dayjs(startTime).toDate()
      : dayjs(endTime).toDate(),
  );

// live, then the closest one, then the past ones by season
export const groupTourneys = (tourneys: Tourney[], now = dayjs()) => {
  const sorted = [...tourneys].sort((a, b) =>
    dayjs(b.startTime).diff(a.startTime),
  );
  const isPast = (t: Tourney) => now.isAfter(t.endTime);
  const isComing = (t: Tourney) => !isPast(t) && now.isBefore(t.startTime);
  const past = sorted.filter(isPast);
  // the last ones without a season
  const seasons = [...new Set(past.map((t) => t.season || ""))].sort((a, b) =>
    b.localeCompare(a),
  );
  return {
    live: sorted.filter((t) => !isPast(t) && !isComing(t)),
    coming: sorted.filter(isComing).reverse(),
    seasons: seasons.map((season) => ({
      season,
      tourneys: past.filter((t) => (t.season || "") == season),
    })),
  };
};
