import dayjs from "dayjs";
import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import CJoliCard, { CJoliTitle } from "../../components/CJoliCard";
import { useCJoli } from "../../hooks/useCJoli";
import { usePath } from "../../hooks/useUid";
import { useUser } from "../../hooks/useUser";
import { Match, Team } from "../../models";
import ScoreCards from "../home/ScoreCards";
import { useScoresToDo } from "../home/useScoresToDo";

// first on the page of the team, for the visitor who has its link
const LinkScores = ({ team }: { team: Team }) => {
  const { matches, isTeamInMatch, getTeamInfo } = useCJoli();
  const { linkTeamIds } = useUser();
  const { toDo, sent } = useScoresToDo();
  const { t } = useTranslation();
  const path = usePath();
  if (!linkTeamIds.includes(team.id)) {
    return null;
  }
  const isOwn = (match: Match) => isTeamInMatch(team.id, match);
  const ownToDo = toDo.filter(isOwn);
  const next = matches
    .filter((m) => !m.done && isOwn(m) && dayjs(m.time).isAfter(dayjs()))
    .sort((a, b) => dayjs(a.time).diff(b.time))[0];
  return (
    <CJoliCard
      className="mb-3 flex flex-col gap-3 p-3 md:p-4"
      data-testid="linkScores"
    >
      <CJoliTitle>
        <Trans i18nKey="proposal.canScore">
          You can fill in the scores of this team
        </Trans>
      </CJoliTitle>
      {ownToDo.length == 0 && (
        <p>
          <Trans i18nKey="proposal.nothing">
            No score to fill in at the moment
          </Trans>
        </p>
      )}
      <ScoreCards
        title={t("proposal.toDo", "Scores to fill in")}
        matches={ownToDo}
      />
      <ScoreCards
        title={t("proposal.sentList", "Scores sent")}
        matches={sent.filter(isOwn)}
      />
      {next && (
        <Link to={`${path}match/${next.id}`} className="underline">
          {t("match.next", "Next match")} : {dayjs(next.time).format("dddd LT")}{" "}
          · {getTeamInfo(next.positionIdA).name} –{" "}
          {getTeamInfo(next.positionIdB).name}
        </Link>
      )}
    </CJoliCard>
  );
};

export default LinkScores;
