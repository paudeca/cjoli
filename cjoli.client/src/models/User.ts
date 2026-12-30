import { UserConfig } from "./UserConfig";

export interface User {
  id: number;
  login: string;
  password: string;
  // PLAYER: a pseudonym and a code, only for the forecasts
  role?: "ADMIN" | "PLAYER";
  configs?: UserConfig[];
}
