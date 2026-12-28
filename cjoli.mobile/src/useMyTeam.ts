import { useState } from "react";
import type { Tourney } from "../../cjoli.client/src/models";
import { chooseTeam, getMyTeamId, parseTeamIds } from "./myTeams";
import { readFile, writeFile } from "./storage";

const FILE = "my-teams.json";

// the team followed in this tourney, kept on the phone
export const useMyTeam = ({ teams }: Tourney) => {
  const [ids, setIds] = useState(() => parseTeamIds(readFile(FILE) ?? ""));
  const tourneyTeamIds = teams.map((team) => team.id);
  const saveMyTeam = (teamId?: number) => {
    const newIds = chooseTeam(ids, tourneyTeamIds, teamId);
    setIds(newIds);
    writeFile(FILE, JSON.stringify(newIds));
  };
  return { myTeamId: getMyTeamId(ids, tourneyTeamIds), saveMyTeam };
};
