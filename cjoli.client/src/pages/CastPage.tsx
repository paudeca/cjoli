import { useQuery } from "@tanstack/react-query";
import dayjs from "dayjs";
import { TouchEvent, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Loading from "../components/Loading";
import { useApi } from "../hooks/useApi";
import { useCJoli } from "../hooks/useCJoli";
import { useServer } from "../hooks/useServer";
import useUid from "../hooks/useUid";
import CastControls from "./cast/CastControls";
import useAutoAdvance from "./cast/useAutoAdvance";
import { useSlides } from "./cast/useSlides";

const SWIPE = 50;
const DURATION = 12000;

const shuffle = <T,>(values: T[]) =>
  values
    .map((value) => ({ value, sort: Math.random() }))
    .sort((a, b) => a.sort - b.sort)
    .map(({ value }) => value);

const useNow = () => {
  const [now, setNow] = useState(() => dayjs());
  useEffect(() => {
    const id = setInterval(() => setNow(dayjs()), 10000);
    return () => clearInterval(id);
  }, []);
  return now;
};

// keeps the fullcast screen, which has no menu, in the connected users
const ServerConnection = () => {
  useServer();
  return null;
};

const CastPage = ({ xl }: { xl?: boolean }) => {
  const { gallery } = useCJoli(xl ? "fullcast" : "cast");
  const { getGallery, getRanking } = useApi();
  const uid = useUid();
  const [searchParams] = useSearchParams();
  const [position, setPosition] = useState({ key: "", index: 0 });
  const [isPaused, setIsPaused] = useState(false);
  const touchX = useRef(0);

  const ranking = useQuery({ ...getRanking(uid), refetchInterval: 10000 });
  const { isLoading, refetch } = useQuery(getGallery(uid, 0, false, true));
  const photos = useMemo(
    () => shuffle(gallery?.messages.map((m) => m.mediaUrl) ?? []),
    [gallery],
  );

  const slides = useSlides(useNow(), photos);
  // a new result or photo can add a slide before this one
  const found = slides.findIndex((s) => s.key == position.key);
  const active = found < 0 ? position.index % slides.length : found;

  const goTo = (index: number) => {
    if (index == 0) refetch();
    setPosition({ key: slides[index].key, index });
  };
  const move = (step: number) =>
    goTo((active + step + slides.length) % slides.length);

  // ?time= is the duration of a slide
  const duration = parseInt(searchParams.get("time") ?? "") || DURATION;
  useAutoAdvance(slides[active].key, isPaused ? 0 : duration, () => move(1));

  const onTouchEnd = (e: TouchEvent) => {
    const delta = e.changedTouches[0].clientX - touchX.current;
    if (Math.abs(delta) > SWIPE) {
      move(delta < 0 ? 1 : -1);
    }
  };

  return (
    <Loading ready={!isLoading && !ranking.isLoading}>
      {xl && <ServerConnection />}
      {/* the text follows the size of the screen */}
      <div
        className={`[container-type:size] ${xl ? "h-dvh" : "h-[calc(100dvh-5rem)]"}`}
        onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
        onTouchEnd={onTouchEnd}
      >
        <div
          key={slides[active].key}
          data-testid={slides[active].key}
          className="h-full p-2 text-[max(0.8rem,min(4.2cqh,2.4cqw))]"
        >
          {slides[active].content}
        </div>
      </div>
      <CastControls
        index={active}
        count={slides.length}
        onChange={goTo}
        isPaused={isPaused}
        onPause={() => setIsPaused(!isPaused)}
        isFullscreen={xl}
      />
    </Loading>
  );
};

export default CastPage;
