import { TeamData } from "./TeamData";
import { TeamPlayer } from "./TeamPlayer";

export interface Team {
  id: number;
  name: string;
  shortName: string;
  fullName: string;
  logo?: string;
  youngest?: string;
  datas?: TeamData;
  roster?: TeamPlayer[];
  alias?: string;
  primaryColor?: string;
  secondaryColor?: string;
}
