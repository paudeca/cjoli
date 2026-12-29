import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { Trans, useTranslation } from "react-i18next";
import CJoliCard, { CJoliTitle } from "../components/CJoliCard";
import CJoliSection from "../components/CJoliSection";
import Loading from "../components/Loading";
import { useApi } from "../hooks/useApi";
import { useCJoli } from "../hooks/useCJoli";
import { useServer } from "../hooks/useServer";
import useUid from "../hooks/useUid";
import { hasForecasts } from "./rank/places";
import RankTableUser from "./rank/RankTableUser";

// same points as CalculateBetScore on the server
const Rules = () => {
  const { t } = useTranslation();
  const rules = [
    { points: 10, label: t("forecast.exact", "The exact score") },
    { points: 5, label: t("forecast.result", "Otherwise, the right result") },
    {
      points: 2,
      label: t("forecast.diff", "And the right goal difference, except a draw"),
    },
    {
      points: 1,
      label: t("forecast.goals", "For each team, the right number of goals"),
    },
  ];
  return (
    <CJoliCard className="mt-3 p-3">
      <CJoliTitle className="mb-2">
        <Trans i18nKey="forecast.rules">Points for each match</Trans>
      </CJoliTitle>
      <ul className="divide-y divide-separator">
        {rules.map(({ points, label }) => (
          <li key={points} className="flex items-center gap-3 py-2">
            <b className="w-10 shrink-0 text-center text-lg">+{points}</b>
            {label}
          </li>
        ))}
      </ul>
    </CJoliCard>
  );
};

const ForecastPage = () => {
  const { ranking } = useCJoli("ranking");
  const { register } = useServer();
  const { getRanking } = useApi();
  const uid = useUid();
  const { isLoading, refetch } = useQuery(getRanking(uid));

  useEffect(() => {
    register("updateRanking", async () => {
      refetch();
    });
  }, [register, refetch]);

  return (
    <Loading ready={!isLoading}>
      <CJoliSection>
        {hasForecasts(ranking) ? (
          <RankTableUser />
        ) : (
          <CJoliCard className="p-3">
            <Trans i18nKey="forecast.none">
              Nobody has made a forecast in this tourney
            </Trans>
          </CJoliCard>
        )}
        <Rules />
      </CJoliSection>
    </Loading>
  );
};

export default ForecastPage;
