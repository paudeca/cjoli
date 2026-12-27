import { useEffect, useRef } from "react";

const STEP = 5000;
// part of the previous screen still visible after a scroll
const OVERLAP = 250;

// scrolls down the slide, then goes to the next one
const useAutoAdvance = (active: number, time: number, next: () => void) => {
  // read by the timers, which only restart when the slide changes
  const nextRef = useRef(next);
  useEffect(() => {
    nextRef.current = next;
  });

  useEffect(() => {
    const id = setInterval(() => {
      const bottom = window.scrollY + window.innerHeight;
      if (bottom + 1 < document.documentElement.scrollHeight) {
        window.scrollTo({ top: bottom - OVERLAP, behavior: "smooth" });
      } else {
        nextRef.current();
      }
    }, STEP);
    return () => clearInterval(id);
  }, [active]);

  // ?time= is the maximum duration of a slide
  useEffect(() => {
    if (time > 0) {
      const id = setInterval(() => nextRef.current(), time);
      return () => clearInterval(id);
    }
  }, [active, time]);
};

export default useAutoAdvance;
