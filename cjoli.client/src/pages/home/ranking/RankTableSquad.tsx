import { Match, Phase, Score, Squad } from "../../../models";
import SimulationIcon from "../../../components/SimulationIcon";
import CJoliTooltip from "../../../components/CJoliTooltip";
import { Trans, useTranslation } from "react-i18next";
import { useCJoli } from "../../../hooks/useCJoli";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeftSquareFill,
  ArrowRightSquareFill,
} from "react-bootstrap-icons";
import useUid, { usePath } from "../../../hooks/useUid";
import useScreenSize from "../../../hooks/useScreenSize";
import * as cjoliService from "../../../services/cjoliService";
import RankTableScore from "./RankTableScore";
import { useUser } from "../../../hooks/useUser";
import { CJoliTitle } from "../../../components/CJoliCard";
import IconButton from "../../../components/IconButton";
import { useStats } from "./stats";

interface RankTableSquadProps {
  phase: Phase;
  squad?: Squad;
  squads: Squad[];
}

const RankTableSquad = ({ phase, squad, squads }: RankTableSquadProps) => {
  const { tourney, ranking, loadRanking, isCastPage, classNamesCast, isXl } =
    useCJoli();
  const { squadId } = useParams();
  const navigate = useNavigate();
  const uid = useUid();
  const path = usePath();
  const { isMobile } = useScreenSize();
  const { t } = useTranslation();
  const { userConfig } = useUser();
  // on mobile, they are under the name of the team
  const stats = useStats(tourney).filter(
    (s) => !isMobile && (!isXl || !s.hideXl),
  );

  if (!tourney) {
    return null;
  }

  const datas: Score[] =
    (squad
      ? ranking?.scores.scoreSquads.find((s) => s.squadId == squad.id)?.scores
      : ranking?.scores.scorePhases[phase.id]) ?? [];
  const matches: Match[] =
    squad?.matches ?? phase.squads.flatMap((s) => s.matches);
  const userMatches = matches
    .filter((m) => m.userMatch && !m.done && userConfig.useCustomEstimate)
    .map((m) => m.userMatch!.id);

  const name = squad?.name ?? phase.name;
  const { padding } = classNamesCast;

  return (
    <div className="p-2 md:p-4">
      <CJoliTitle className="mb-2">
        {squadId && !isCastPage && (
          <IconButton
            label={t("button.back", "Back")}
            onClick={() => navigate(`${path}phase/${phase.id}`)}
          >
            <ArrowLeftSquareFill size={24} />
          </IconButton>
        )}
        <span className={classNamesCast.title}>{name}</span>
        <SimulationIcon
          show={userMatches.length > 0}
          title={`${t("rank.simulation", "Simulation")} - ${name}`}
          onRemove={async () =>
            loadRanking(await cjoliService.clearSimulations(uid, userMatches))
          }
        />
        {!isCastPage && squad && !squadId && squads.length > 1 && (
          <IconButton
            label={name}
            onClick={() =>
              navigate(`${path}phase/${phase.id}/squad/${squad.id}`)
            }
          >
            <ArrowRightSquareFill size={24} />
          </IconButton>
        )}
      </CJoliTitle>
      <table
        className={`cj-table ${isMobile ? "table-fixed" : ""} ${classNamesCast.table ?? ""}`}
      >
        <thead>
          <tr>
            <th className={`w-9 ${padding ?? ""}`}>#</th>
            <th className={isMobile ? "" : `w-1/2 ${padding ?? ""}`}>
              <Trans i18nKey="rank.team">Team</Trans>
            </th>
            <th className={`cj-focus w-11 ${padding ?? ""}`}>
              <CJoliTooltip info={t("rank.total", "Points")}>PTS</CJoliTooltip>
            </th>
            {stats.map((s) => (
              <th key={s.key} className={`w-10 ${padding ?? ""}`}>
                <CJoliTooltip info={s.info}>{s.label}</CJoliTooltip>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {datas.map((score) => (
            <RankTableScore
              key={score.positionId}
              score={score}
              phase={phase}
              squad={squad}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default RankTableSquad;
