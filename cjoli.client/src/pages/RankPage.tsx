import CJoliCard from "../components/CJoliCard";
import CJoliSection from "../components/CJoliSection";
import { useTranslation } from "react-i18next";
import { useEffect } from "react";
import useUid from "../hooks/useUid";
import Loading from "../components/Loading";
import { useQuery } from "@tanstack/react-query";
import { useServer } from "../hooks/useServer";
import { useApi } from "../hooks/useApi";
import { useCJoli } from "../hooks/useCJoli";
import CJoliTabs from "../components/CJoliTabs";
import { useNavigate, useParams } from "react-router-dom";
import RankTableTourney from "./rank/RankTableTourney";
import RankTableUser from "./rank/RankTableUser";
import TimeLineTourney from "./rank/TimeLineTourney";
import TimeLineUser from "./rank/TimeLineUser";

const RankPage = () => {
  useCJoli("ranking");
  const { register, path } = useServer();
  const { getRanking } = useApi();
  const navigate = useNavigate();
  const { mode } = useParams();
  const uid = useUid();
  const { t } = useTranslation();

  const { isLoading, refetch } = useQuery(getRanking(uid));

  useEffect(() => {
    register("updateRanking", async () => {
      refetch();
    });
  }, [register, refetch]);

  return (
    <Loading ready={!isLoading}>
      <CJoliSection>
        <CJoliTabs
          tabs={[
            { id: "tourney", label: t("rank.team", "Team") },
            { id: "users", label: t("rank.users", "Users") },
          ]}
          onSelect={(key) => navigate(`${path}ranking/${key}`)}
          active={mode == "users" ? "users" : "tourney"}
        />
        {mode == "users" ? <RankTableUser /> : <RankTableTourney />}
        <CJoliCard className="mt-4 p-3">
          {mode == "users" ? <TimeLineUser /> : <TimeLineTourney />}
        </CJoliCard>
      </CJoliSection>
    </Loading>
  );
};

export default RankPage;
