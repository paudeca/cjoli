import { Button } from "@heroui/react";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import { ArrowLeft } from "react-bootstrap-icons";
import { useLocation, useNavigate } from "react-router-dom";
import CJoliCard, { CJoliTitle } from "../components/CJoliCard";
import CJoliSection from "../components/CJoliSection";
import CJoliTabs from "../components/CJoliTabs";
import Loading from "../components/Loading";
import { useApi } from "../hooks/useApi";
import { useCJoli } from "../hooks/useCJoli";
import { useServer } from "../hooks/useServer";
import useUid from "../hooks/useUid";
import { useUser } from "../hooks/useUser";
import JoinForm from "./forecast/JoinForm";
import MyForecasts from "./forecast/MyForecasts";
import PlayerCard from "./forecast/PlayerCard";
import { isOpen } from "./forecast/upcoming";
import { hasForecasts } from "./rank/places";
import RankTableBetTeam from "./rank/RankTableBetTeam";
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

const Ranking = () => {
  const { ranking } = useCJoli();
  return (
    <>
      {hasForecasts(ranking) ? (
        <>
          <RankTableUser />
          <RankTableBetTeam />
        </>
      ) : (
        <CJoliCard className="p-3">
          <Trans i18nKey="forecast.none">
            The ranking starts after the first finished match
          </Trans>
        </CJoliCard>
      )}
      <Rules />
    </>
  );
};

const ForecastPage = () => {
  const { matches } = useCJoli("ranking");
  const { user } = useUser();
  const { t } = useTranslation();
  const [tab, setTab] = useState("mine");
  const { register } = useServer();
  const { getRanking } = useApi();
  const uid = useUid();
  const navigate = useNavigate();
  // "default": the first page opened, from the QR code for example
  const isFirstPage = useLocation().key == "default";
  const { isLoading, refetch } = useQuery(getRanking(uid));

  useEffect(() => {
    register("updateRanking", async () => {
      refetch();
    });
  }, [register, refetch]);

  const hasMatch = matches.some(isOpen);
  return (
    <Loading ready={!isLoading}>
      <CJoliSection>
        <div className="mb-3">
          <Button
            variant="outline"
            className="bg-white text-team-title"
            onPress={() => (isFirstPage ? navigate(`/${uid}`) : navigate(-1))}
          >
            <ArrowLeft /> <Trans i18nKey="button.back">Back</Trans>
          </Button>
        </div>
        {/* once the tourney is over, only the ranking is left */}
        {hasMatch && (
          <CJoliTabs
            tabs={[
              { id: "mine", label: t("forecast.mine", "My forecasts") },
              { id: "ranking", label: t("rank.ranking", "Ranking") },
            ]}
            active={tab}
            onSelect={setTab}
          />
        )}
        {!hasMatch || tab == "ranking" ? (
          <Ranking />
        ) : user ? (
          <>
            <PlayerCard />
            <MyForecasts />
          </>
        ) : (
          <JoinForm />
        )}
      </CJoliSection>
    </Loading>
  );
};

export default ForecastPage;
