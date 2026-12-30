import { Dayjs } from "dayjs";
import { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useCJoli } from "../../hooks/useCJoli";
import { Phase } from "../../models";
import { friendlyToMatch } from "../home/match/friendlyToMatch";
import { getPlace } from "../rank/places";
import { getPlayers } from "../rank/players";
import CastFrame from "./CastFrame";
import { PlaceTable, PlayerTable, ScoreTable } from "./CastTables";
import MatchLines from "./MatchLines";
import QrCodes from "./QrCodes";
import {
  byTime,
  getActivePhases,
  getNow,
  getPages,
  getResults,
  hasMatches,
  LARGE,
  MATCHES,
  TEAMS,
} from "./slides";

interface Slide {
  key: string;
  content: ReactNode;
}

// eslint-disable-next-line max-lines-per-function
export const useSlides = (now: Dayjs, photos: string[]): Slide[] => {
  const { matches, phases = [], ranking } = useCJoli();
  const { t } = useTranslation();

  const getSlide = (key: string, title: string, content: ReactNode): Slide => ({
    key,
    content: (
      <CastFrame title={title} now={now}>
        {content}
      </CastFrame>
    ),
  });
  // the number of the page, only when there are several ones
  const getSlides = <T,>(
    [key, title]: [string, string],
    pages: T[][],
    render: (page: T[]) => ReactNode,
  ) =>
    pages.map((page, i) =>
      getSlide(
        `${key}-${i}`,
        pages.length > 1 ? `${title} ${i + 1}/${pages.length}` : title,
        render(page),
      ),
    );

  const friendlies = phases.flatMap((phase) =>
    phase.events
      .filter((e) => e.eventType == "Friendly")
      .map((e) => friendlyToMatch(e, phase.id)),
  );
  const allMatches = [...matches, ...friendlies];
  const { current, next } = getNow(allMatches, now);
  const nextTitle = t("cast.next", "Next matches");

  const getPhaseSlides = (phase: Phase) =>
    phase.squads.flatMap((squad) => {
      const title =
        squad.name == phase.name ? phase.name : `${phase.name} · ${squad.name}`;
      return hasMatches(squad)
        ? getSlides(
            [`squad-${squad.id}`, title],
            getPages([...squad.matches].sort(byTime), MATCHES),
            (page) => <MatchLines matches={page} />,
          )
        : getSlides(
            [`squad-${squad.id}`, title],
            getPages(
              ranking?.scores.scoreSquads.find((s) => s.squadId == squad.id)
                ?.scores ?? [],
              TEAMS,
            ),
            (page) => <ScoreTable scores={page} />,
          );
    });

  const places = (ranking?.tourney.ranks ?? []).map((rank) => ({
    rank,
    ...getPlace(rank, ranking!, now),
  }));

  // the podium, on one slide even with many equal places
  const players = getPlayers(ranking)
    .filter((p) => p.rank <= 3)
    .slice(0, TEAMS);

  const slides = [
    ...(current.length + next.length > 0
      ? [
          getSlide(
            "now",
            current.length ? t("cast.now", "Now") : nextTitle,
            <>
              <MatchLines
                matches={current}
                className={current.length > 1 ? "" : LARGE}
              />
              {current.length > 0 && next.length > 0 && (
                <h2 className="mt-[0.5em] font-bold text-team-title">
                  {nextTitle}
                </h2>
              )}
              <MatchLines matches={next} className="" />
            </>,
          ),
        ]
      : []),
    ...getSlides(
      ["results", t("cast.results", "Latest results")],
      getPages(getResults(allMatches), MATCHES),
      (page) => <MatchLines matches={page} />,
    ),
    ...getActivePhases(phases).flatMap(getPhaseSlides),
    ...(places.some((p) => p.positionId)
      ? getSlides(
          ["places", t("rank.finalRanking", "Final ranking")],
          getPages(places, TEAMS),
          (page) => <PlaceTable places={page} />,
        )
      : []),
    ...(players.length
      ? [
          getSlide(
            "forecasts",
            t("cast.podium", "Best forecasts"),
            <PlayerTable players={players} />,
          ),
        ]
      : []),
    getSlide("qrcode", ranking?.tourney.name ?? "", <QrCodes />),
  ];

  // a photo after every two slides
  return slides.flatMap((slide, i) => {
    const photo = i % 2 ? photos[(i - 1) / 2] : undefined;
    return photo
      ? [
          slide,
          {
            key: `photo-${i}`,
            content: (
              <img src={photo} alt="" className="size-full object-contain" />
            ),
          },
        ]
      : [slide];
  });
};
