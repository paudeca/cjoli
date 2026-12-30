import { useEffect, useRef } from "react";

const useAutoAdvance = (
  active: string | undefined,
  duration: number,
  next: () => void,
) => {
  // read by the timer, which only restarts when the slide changes
  const nextRef = useRef(next);
  useEffect(() => {
    nextRef.current = next;
  });

  // 0: paused
  useEffect(() => {
    if (duration > 0) {
      const id = setInterval(() => nextRef.current(), duration);
      return () => clearInterval(id);
    }
  }, [active, duration]);
};

export default useAutoAdvance;
