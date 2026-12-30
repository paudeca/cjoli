import { useIsFocused } from "expo-router";
import { useCallback, useState } from "react";
import { URL } from "./api";
import { createChat, EMPTY_CHAT } from "./chat";
import { useConnection } from "./useLiveRanking";

// the discussion with the assistant, as long as the screen is open
export const useChat = (uid: string, myTeamId?: number) => {
  const isFocused = useIsFocused();
  const [state, setState] = useState(EMPTY_CHAT);
  const [chat] = useState(() => createChat(setState));
  useConnection(
    useCallback(() => chat.connect(URL, uid, myTeamId), [chat, uid, myTeamId]),
    isFocused,
  );
  return { ...state, state, ask: chat.ask };
};
