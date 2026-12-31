import { Chip } from "@heroui/react";
import dayjs from "dayjs";
import { ReactNode } from "react";
import { ChevronRight } from "react-bootstrap-icons";
import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import CJoliCard, { CJoliTitle } from "../../components/CJoliCard";
import CJoliSection from "../../components/CJoliSection";
import ScoreBadge from "../../components/ScoreBadge";
import TeamName from "../../components/TeamName";
import { useCJoli } from "../../hooks/useCJoli";
import { usePath } from "../../hooks/useUid";
import { useUser } from "../../hooks/useUser";
import { Match } from "../../models";
import { isLiveMatch, isUpcoming, toLiveScore } from "../match/matchSheet";
import { friendlyToMatch } from "./match/friendlyToMatch";
import LiveChip from "./match/LiveChip";

// the whole card opens the match sheet
const CardTitle = ({
  match,
  children,
}: {
  match?: Match;
  children: ReactNode;
}) => {
  const path = usePath();
  // a friendly match has no sheet
  if (!match || match.isEvent) return <CJoliTitle>{children}</CJoliTitle>;
  return (
    <CJoliTitle>
      <Link
        to={`${path}match/${match.id}`}
        className="flex-1 after:absolute after:inset-0"
      >
        {children}
      </Link>
      <ChevronRight size={20} className="shrink-0" />
    </CJoliTitle>
  );
};

const TeamMatchView = ({ match, teamId }: { match: Match; teamId: number }) => {
  const { getSquad, findTeam } = useCJoli();
  const { t } = useTranslation();
  const isLive = isLiveMatch(match);
  const score = isLive ? toLiveScore(match) : match;
  const details = [
    dayjs(match.time).format("dddd LL"),
    match.isEvent
      ? t("event.friendly", "🤝 Friendly match")
      : getSquad(match.squadId)?.name,
    match.location,
  ].filter(Boolean);
  const teams = [
    { mode: "A", positionId: match.positionIdA, forfeit: match.forfeitA },
    { mode: "B", positionId: match.positionIdB, forfeit: match.forfeitB },
  ] as const;
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-1 text-sm text-gray-600">
        <span className="min-w-0 flex-1">
          <b className="text-base text-black">
            {dayjs(match.time).format("LT")}
          </b>
          {` · ${details.join(" · ")}`}
        </span>
        {isLive && <LiveChip />}
      </div>
      {teams.map(({ mode, positionId, forfeit }) => (
        <div
          key={mode}
          className="flex min-h-10 items-center justify-between gap-2"
        >
          <TeamName
            positionId={positionId}
            hideFavorite
            className={
              findTeam({ positionId })?.id == teamId
                ? "font-semibold text-team-title"
                : ""
            }
          />
          {forfeit && (
            <Chip variant="primary" color="danger" className="ml-auto">
              <Trans i18nKey="match.forfeit">Forfeit</Trans>
            </Chip>
          )}
          {score.done && <ScoreBadge match={score} mode={mode} />}
        </div>
      ))}
    </div>
  );
};

// the next and the last match of the favorite team, in any phase
const NextMatch = () => {
  const { matches, phases, getTeam, isTeamInMatch } = useCJoli();
  const { userConfig } = useUser();
  const teamId = userConfig.favoriteTeamId;
  if (!teamId || !getTeam(teamId)) return null;

  const friendlies = (phases ?? []).flatMap((phase) =>
    phase.events
      .filter((e) => e.eventType == "Friendly")
      .map((e) => friendlyToMatch(e, phase.id)),
  );
  const allMatches = [...matches, ...friendlies].sort((a, b) =>
    dayjs(a.time).diff(b.time),
  );
  const upcoming = allMatches.filter(isUpcoming);
  const match = upcoming.find((m) => isTeamInMatch(teamId, m));
  const lastMatch = allMatches
    .reverse()
    .find((m) => m.done && isTeamInMatch(teamId, m));
  if (upcoming.length == 0 && !lastMatch) return null;

  return (
    <CJoliSection className="grid auto-cols-fr gap-4 md:grid-flow-col">
      {upcoming.length > 0 && (
        <CJoliCard
          data-testid="nextMatch"
          className="relative flex flex-col gap-2 p-3 md:p-4"
        >
          <CardTitle match={match}>
            <Trans i18nKey="match.nextTeam">Next match of my team</Trans>
          </CardTitle>
          {match ? (
            <TeamMatchView match={match} teamId={teamId} />
          ) : (
            // the teams of the last phases are known late
            <Trans i18nKey="match.nextUnknown">Not known yet</Trans>
          )}
        </CJoliCard>
      )}
      {lastMatch && (
        <CJoliCard
          data-testid="lastMatch"
          className="relative flex flex-col gap-2 p-3 md:p-4"
        >
          <CardTitle match={lastMatch}>
            <Trans i18nKey="match.lastTeam">Last match of my team</Trans>
          </CardTitle>
          <TeamMatchView match={lastMatch} teamId={teamId} />
        </CJoliCard>
      )}
    </CJoliSection>
  );
};

export default NextMatch;
