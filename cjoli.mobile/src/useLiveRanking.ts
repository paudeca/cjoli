import { useCallback, useEffect } from "react";
import { AppState } from "react-native";
import { URL } from "./api";
import { listenRanking } from "./live";

// no connection in the background, to save the battery.
// connect returns a function to stop, and must be stable
export const useConnection = (
  connect: () => () => void,
  isEnabled: boolean,
) => {
  useEffect(() => {
    if (!isEnabled) return;
    let stop: (() => void) | undefined;
    const onChange = (state?: string | null) => {
      stop?.();
      stop = state == "background" ? undefined : connect();
    };
    onChange(AppState.currentState);
    const subscription = AppState.addEventListener("change", onChange);
    return () => {
      subscription.remove();
      stop?.();
    };
  }, [connect, isEnabled]);
};

// the query updates itself when the app comes back
export const useLiveRanking = (
  uid: string,
  refetch: () => unknown,
  isFocused: boolean,
) =>
  useConnection(
    useCallback(() => listenRanking(URL, uid, refetch), [uid, refetch]),
    isFocused,
  );
