import { useQuery } from "@tanstack/react-query";
import { useCJoli } from "../../../hooks/useCJoli";
import { useSimulation } from "../../../hooks/useSimulation";
import useUid from "../../../hooks/useUid";
import { Phase, Ranking, Squad } from "../../../models";
import * as cjoliService from "../../../services/cjoliService";
import { getMoves } from "../../rank/simulation";

const getScores = ({ scores }: Ranking, phase: Phase, squad?: Squad) =>
  (squad
    ? scores.scoreSquads.find((s) => s.squadId == squad.id)?.scores
    : scores.scorePhases[phase.id]) ?? [];

// the places won or lost with the tried scores, by position
export const useMoves = (phase: Phase, squad?: Squad) => {
  const uid = useUid();
  const { ranking } = useCJoli();
  const { count } = useSimulation();
  const { data: base } = useQuery({
    queryKey: ["simulation", uid],
    queryFn: () => cjoliService.simulate(uid, {}),
    enabled: count > 0,
    // the real scores change it
    refetchInterval: 60000,
  });
  return count > 0 && base && ranking
    ? getMoves(
        [ranking, getScores(ranking, phase, squad)],
        [base, getScores(base, phase, squad)],
      )
    : undefined;
};
