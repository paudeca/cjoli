import { File, Paths } from "expo-file-system";
import { useState } from "react";
import type { Tourney } from "../../cjoli.client/src/models";
import { chooseTeam, getMyTeamId, parseTeamIds } from "./myTeams";

const file = new File(Paths.document, "my-teams.json");

const readTeamIds = () => {
  try {
    return file.exists ? parseTeamIds(file.textSync()) : [];
  } catch {
    return [];
  }
};

// the team followed in this tourney, kept on the phone
export const useMyTeam = ({ teams }: Tourney) => {
  const [ids, setIds] = useState(readTeamIds);
  const tourneyTeamIds = teams.map((team) => team.id);
  const saveMyTeam = (teamId?: number) => {
    const newIds = chooseTeam(ids, tourneyTeamIds, teamId);
    setIds(newIds);
    try {
      file.writeSync(JSON.stringify(newIds));
    } catch (error) {
      console.warn("My team is not saved", error);
    }
  };
  return { myTeamId: getMyTeamId(ids, tourneyTeamIds), saveMyTeam };
};
