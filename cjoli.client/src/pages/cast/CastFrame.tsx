import { Dayjs } from "dayjs";
import { ReactNode } from "react";

interface CastFrameProps {
  title: string;
  now: Dayjs;
  children: ReactNode;
}

// one slide: the title, the time, and a content which never scrolls
const CastFrame = ({ title, now, children }: CastFrameProps) => (
  <section className="flex h-full flex-col rounded-[0.5em] bg-white px-[0.8em] py-[0.5em] text-black">
    <h1 className="flex shrink-0 items-baseline justify-between gap-[1em] pb-[0.3em] text-[1.4em] leading-tight font-bold text-team-title">
      <span className="truncate">{title}</span>
      <time className="shrink-0 text-black">{now.format("LT")}</time>
    </h1>
    <div className="flex min-h-0 flex-1 flex-col justify-center overflow-hidden">
      {children}
    </div>
  </section>
);

export default CastFrame;
