import { RankingStackMemo } from "./home/RankingStack";
import { MatchesStackMemo } from "./home/MatchesStack";
import Loading from "../components/Loading";
import { useParams } from "react-router-dom";
import { useCJoli } from "../hooks/useCJoli";
import useUid from "../hooks/useUid";
import { useQuery } from "@tanstack/react-query";
import { useServer } from "../hooks/useServer";
import { useEffect, useState } from "react";
import CJoliSection from "../components/CJoliSection";
import CJoliCard from "../components/CJoliCard";
import { Alert, Button } from "@heroui/react";
import { Trans } from "react-i18next";
import { useApi } from "../hooks/useApi";
import Announcement from "./home/Announcement";
import RankStack from "./home/RankStack";
import ToDo from "./home/ToDo";
import ForecastCard from "./home/ForecastCard";
import Scorers from "./home/Scorers";
import NextMatch from "./home/NextMatch";
import { getCurrentMatch } from "./match/matchSheet";
import { getPlace } from "./rank/places";
import { hasEstimates } from "./rank/simulation";
import { useModal } from "../hooks/useModal";
import useScreenSize from "../hooks/useScreenSize";
import { useSimulation } from "../hooks/useSimulation";

const HomePage = () => {
  const { phases, matches, ranking } = useCJoli("home");
  const { sendMessage, register } = useServer();
  const { getRanking } = useApi();
  const uid = useUid();
  const { phaseId } = useParams();
  // back from a match, the page is shown at once: empty, it would lose its scroll
  const [loading, setLoading] = useState(ranking?.tourney?.uid != uid);
  const { isInFrame } = useScreenSize();
  const { isOn } = useSimulation();

  const { refetch, isFetching } = useQuery(getRanking(uid));
  const { setShow: showLogin } = useModal("login");

  useEffect(() => {
    !isFetching && sendMessage({ type: "selectTourney", uid });
    !isFetching && setLoading(false);
  }, [uid, isFetching, sendMessage]);

  useEffect(() => {
    register("updateRanking", async () => {
      refetch();
    });
  }, [refetch, register]);

  let phase =
    phases && phases.find((p) => phaseId && p.id == parseInt(phaseId));
  if (!phase && phases && phases?.length > 0) {
    const phaseId = getCurrentMatch(matches)?.phaseId;
    phase = phases.find((p) => p.id == phaseId) ?? phases[0];
  }
  // the simulation also plays the finals
  const isSimulation = isOn && hasEstimates(ranking);
  const hasPlace = ranking?.tourney?.ranks?.some(
    (rank) => isSimulation || getPlace(rank, ranking).positionId,
  );
  return (
    <Loading ready={!loading}>
      <Announcement onSaved={refetch} />
      <ToDo />
      <ForecastCard />
      {hasPlace && <RankStack />}
      <NextMatch />
      {phase && <RankingStackMemo phase={phase} />}
      {phase && <MatchesStackMemo phase={phase} />}
      <Scorers />
      {!phase && (
        <CJoliSection>
          <CJoliCard className="flex flex-col items-start gap-3 p-3">
            <Alert status="warning">
              <Alert.Indicator />
              <Alert.Content>
                <Alert.Title>
                  <Trans i18nKey="home.tourneyNotConfigured">
                    Tourney not configured
                  </Trans>
                </Alert.Title>
              </Alert.Content>
            </Alert>
            {isInFrame && (
              <Button onPress={() => showLogin(true)}>
                <Trans i18nKey="menu.login">Login</Trans>
              </Button>
            )}
          </CJoliCard>
        </CJoliSection>
      )}
    </Loading>
  );
};

export default HomePage;
