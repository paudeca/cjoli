import { ReactNode, TouchEvent, useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import dayjs from "dayjs";
import { useSearchParams } from "react-router-dom";
import { useCJoli } from "../hooks/useCJoli";
import { useApi } from "../hooks/useApi";
import { useServer } from "../hooks/useServer";
import useUid from "../hooks/useUid";
import Loading from "../components/Loading";
import { Phase, Team } from "../models";
import RankingStack from "./home/RankingStack";
import MatchesStack from "./home/MatchesStack";
import TeamStack from "./home/TeamStack";
import CastControls from "./cast/CastControls";
import useAutoAdvance from "./cast/useAutoAdvance";

const SWIPE = 50;

const shuffle = <T,>(values: T[]) =>
  values
    .map((value) => ({ value, sort: Math.random() }))
    .sort((a, b) => a.sort - b.sort)
    .map(({ value }) => value);

// teams of the next match of the phase, or two random teams
const chooseTeams = (phase: Phase, teams: Team[]) => {
  const [next] = phase.squads
    .flatMap((s) => s.matches)
    .filter(
      (m) =>
        dayjs(m.time) > dayjs() && !m.done && m.teamIdA > 0 && m.teamIdB > 0,
    )
    .sort((a, b) => (a.time > b.time ? 1 : -1));
  return next
    ? [next.teamIdA, next.teamIdB]
    : shuffle(teams)
        .slice(0, 2)
        .map((team) => team.id);
};

// keeps the fullcast screen, which has no menu, in the connected users
const ServerConnection = () => {
  useServer();
  return null;
};

const CastImage = ({ src, xl }: { src: string; xl?: boolean }) => (
  <img
    src={src}
    alt=""
    className={`mx-auto w-full object-contain ${xl ? "h-dvh" : "h-[calc(100dvh-6rem)]"}`}
  />
);

interface Slide {
  type: "ranking" | "match" | "team" | "image" | "qrcode";
  content: ReactNode;
  phase: Phase;
}

const CastPage = ({ xl }: { xl?: boolean }) => {
  const { gallery, phases, teams, tourney } = useCJoli(
    xl ? "fullcast" : "cast",
  );
  const { getGallery, getRanking } = useApi();
  const uid = useUid();
  const [[teamId, teamIdB], setTeamIds] = useState<number[]>([]);
  const [images, setImages] = useState(gallery?.messages ?? []);
  const [index, setIndex] = useState(0);
  const [searchParams] = useSearchParams();
  const time = parseInt(searchParams.get("time") ?? "");
  const touchX = useRef(0);

  useEffect(() => {
    if (gallery) {
      setImages(shuffle(gallery.messages));
    }
  }, [gallery]);

  useQuery({ ...getRanking(uid), refetchInterval: 10000 });
  const { isLoading, refetch } = useQuery(getGallery(uid, 0, false, true));

  const slides = (phases ?? []).flatMap((phase, i) => {
    const slides: Slide[] = [
      {
        type: "ranking",
        content: <RankingStack phase={phase} modeCast />,
        phase,
      },
      {
        type: "match",
        content: <MatchesStack phase={phase} modeCast />,
        phase,
      },
      {
        type: "team",
        content: <TeamStack teamId={teamId} teamIdB={teamIdB} modeCast />,
        phase,
      },
    ];
    if (images[i]) {
      slides.push({
        type: "image",
        content: <CastImage src={images[i].mediaUrl} xl={xl} />,
        phase,
      });
    }
    if (i == 0 && tourney?.whatsappNumber) {
      slides.push({
        type: "qrcode",
        content: <CastImage src={`/qrcodes/${uid}.png`} xl={xl} />,
        phase,
      });
    }
    return slides;
  });
  // the number of photos can change after a refresh
  const active = slides.length ? index % slides.length : 0;
  const slide = slides[active];

  const goTo = (target: number) => {
    const next = slides[target];
    if (!next) {
      return;
    }
    window.scrollTo({ top: 0, behavior: "instant" });
    // the teams are shown on the slide after the matches
    if (next.type == "match" || !teamId) {
      setTeamIds(chooseTeams(next.phase, teams ?? []));
    }
    if (next.type == "match") {
      refetch();
    }
    setIndex(target);
  };
  const move = (step: number) =>
    goTo((active + step + slides.length) % slides.length);

  useAutoAdvance(active, time, () => move(1));

  const onTouchEnd = (e: TouchEvent) => {
    const delta = e.changedTouches[0].clientX - touchX.current;
    if (Math.abs(delta) > SWIPE) {
      move(delta < 0 ? 1 : -1);
    }
  };

  return (
    <Loading ready={!isLoading}>
      {xl && <ServerConnection />}
      <div
        className={
          slide?.type == "image" || slide?.type == "qrcode" ? "" : "pt-2 pb-14"
        }
        onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
        onTouchEnd={onTouchEnd}
      >
        <div key={active}>{slide?.content}</div>
      </div>
      <CastControls index={active} count={slides.length} onChange={goTo} />
    </Loading>
  );
};

export default CastPage;
