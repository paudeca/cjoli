const KEY = "CJOLI_LINKS";
// the oldest ones are for finished tourneys
const MAX = 10;

// of all the tourneys: the server keeps the ones of the asked tourney
export const getLinks = () => localStorage.getItem(KEY) || undefined;

export const createLinkUrl = (path: string, token: string) =>
  `${window.location.origin}${path}#link=${token}`;

// in the hash, so that the token is in no server log
export const openLink = () => {
  const token = new URLSearchParams(window.location.hash.slice(1)).get("link");
  if (!token || !/^[0-9A-F]{32}$/.test(token)) {
    return false;
  }
  const others = (getLinks() ?? "").split(",").filter((l) => l && l != token);
  localStorage.setItem(KEY, [token, ...others].slice(0, MAX).join(","));
  const { pathname, search } = window.location;
  window.history.replaceState(window.history.state, "", pathname + search);
  return true;
};
