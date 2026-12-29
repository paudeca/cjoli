import { useSyncExternalStore } from "react";

export const MOBILE_WIDTH = 768;

export const isAndroid = () => /android/i.test(navigator.userAgent);

const subscribe = (callback: () => void) => {
  window.addEventListener("resize", callback);
  return () => window.removeEventListener("resize", callback);
};

const useScreenSize = () => {
  // renders again only when the breakpoint is crossed, not on every resize
  const isMobile = useSyncExternalStore(
    subscribe,
    () => window.innerWidth < MOBILE_WIDTH,
  );
  return { isMobile, isInFrame: window.self !== window.top };
};

export default useScreenSize;
