import { useEffect } from "react";
import { AppState } from "react-native";
import { URL } from "./api";
import { listenRanking } from "./live";

// no connection in the background, to save the battery;
// the query updates itself when the app comes back
export const useLiveRanking = (
  uid: string,
  refetch: () => unknown,
  isFocused: boolean,
) => {
  useEffect(() => {
    if (!isFocused) return;
    let stop: (() => void) | undefined;
    const onChange = (state?: string | null) => {
      stop?.();
      stop =
        state == "background" ? undefined : listenRanking(URL, uid, refetch);
    };
    onChange(AppState.currentState);
    const subscription = AppState.addEventListener("change", onChange);
    return () => {
      subscription.remove();
      stop?.();
    };
  }, [uid, refetch, isFocused]);
};
