import React, { ReactNode } from "react";
import { IMatch, Match, Team } from "../../../models";

interface MatchRowProps {
  match: Match;
  imatch: IMatch;
  clearMatch: (match: Match) => Promise<void>;
  teamA?: Team;
  teamB?: Team;
  done: boolean;
  isSimulation: boolean;
  hasLocation: boolean;
}

export const MatchRowContext = React.createContext<MatchRowProps | null>(null);

export const MatchRowProvider = ({
  match,
  imatch,
  clearMatch,
  teamA,
  teamB,
  done,
  isSimulation,
  children,
  hasLocation,
}: MatchRowProps & {
  children: ReactNode;
}) => {
  return (
    <MatchRowContext.Provider
      value={{
        match,
        imatch,
        clearMatch,
        teamA,
        teamB,
        done,
        isSimulation,
        hasLocation,
      }}
    >
      {children}
    </MatchRowContext.Provider>
  );
};
