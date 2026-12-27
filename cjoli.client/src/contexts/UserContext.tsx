import React, { Dispatch } from "react";
import { ShareRights, User } from "../models";
import { UserActions } from "./actions";

interface UserState {
  user?: User;
  shareRights?: ShareRights;
}

export const UserContext = React.createContext<{
  state: UserState;
  dispatch: Dispatch<Action>;
} | null>(null);

const initialState: UserState = {};

type Action =
  | {
      type: UserActions.LOAD_USER;
      payload?: User;
    }
  | { type: UserActions.LOAD_SHARE_RIGHTS; payload: ShareRights };

const reducer = (state: UserState, action: Action) => {
  switch (action.type) {
    case UserActions.LOAD_USER: {
      const user = action.payload;
      return { ...state, user };
    }
    case UserActions.LOAD_SHARE_RIGHTS:
      return { ...state, shareRights: action.payload };
  }
  return state;
};

export const UserProvider = ({ children }: { children: React.ReactNode }) => {
  const [state, dispatch] = React.useReducer(reducer, initialState);

  return (
    <UserContext.Provider
      value={React.useMemo(() => ({ state, dispatch }), [state])}
    >
      {children}
    </UserContext.Provider>
  );
};
