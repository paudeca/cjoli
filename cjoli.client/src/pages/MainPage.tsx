import { Toast } from "@heroui/react";
import { Outlet, useLocation } from "react-router-dom";
import Loading from "../components/Loading";
import MenuNav from "./menu/MenuNav";
import SimulationBanner from "./menu/SimulationBanner";
import { Suspense, useEffect } from "react";
import { useUser } from "../hooks/useUser";
import { useCJoli } from "../hooks/useCJoli";
import { useMainTeams } from "../hooks/useMainTeams";
import useUid from "../hooks/useUid";
import { Trans, useTranslation } from "react-i18next";
import dayjs from "dayjs";
import { useQuery } from "@tanstack/react-query";
import relativeTime from "dayjs/plugin/relativeTime";
import localizedFormat from "dayjs/plugin/localizedFormat";
import duration from "dayjs/plugin/duration";
import { useApi } from "../hooks/useApi";
import { useLogger } from "../hooks/useLogger";
import { useTeamTheme } from "../hooks/useTeamTheme";
import InfoModal from "../components/InfoModal";
import UploadImageModal from "../modals/UploadImageModal";
import useScreenSize from "../hooks/useScreenSize";
import LoginModalMemo from "../modals/LoginModal";
import { findHost } from "./select/tourneys";

dayjs.extend(relativeTime);
dayjs.extend(localizedFormat);
dayjs.extend(duration);

let init = false;

const MainPage = () => {
  const logger = useLogger();
  const {
    selectTourney,
    theme: { primary, secondary },
    teams,
    tourney,
    setColor,
    isCastPage,
    isXl,
  } = useCJoli();
  const uid = useUid();
  const { i18n } = useTranslation();
  const { userConfig } = useUser();
  const { getUser, getTourneys, getShareRights } = useApi();
  const location = useLocation();
  const { t } = useTranslation();
  useTeamTheme(primary, secondary);
  const { isInFrame } = useScreenSize();

  useQuery(getUser());
  useQuery(getShareRights(uid));

  const { isLoading, data: tourneys } = useQuery(getTourneys({}));

  useEffect(() => {
    uid && tourneys && selectTourney(tourneys.find((t) => t.uid === uid)!);
  }, [uid, tourneys, selectTourney]);

  // the colors of a team stay in its tourney
  const favorite = uid
    ? teams?.find((t) => t.id == userConfig.favoriteTeamId)
    : undefined;
  const clubs = useMainTeams(!!uid && !!tourney);
  // not while the favorite team is loading: the colors would change twice
  const isLoadingFavorite = !!userConfig.favoriteTeamId && !teams;
  const host =
    uid && tourney && !isLoadingFavorite ? findHost(tourney, clubs) : undefined;
  const team = favorite ?? host;
  const teamPrimary =
    team?.datas?.primaryColor || team?.primaryColor || "#2b2937f2"; //"#202644",
  const teamSecondary =
    team?.datas?.secondaryColor || team?.secondaryColor || "#952721"; //"#932829",

  useEffect(() => {
    setColor(teamPrimary, teamSecondary);
  }, [teamPrimary, teamSecondary, setColor]);

  useEffect(() => {
    if (!init) {
      logger.info("Start Application CJoli");
      init = true;
    }
  }, [logger]);

  dayjs.locale(i18n.resolvedLanguage);

  useEffect(() => {
    logger.info("Navigation", location.pathname);
  }, [location.pathname, logger]);

  return (
    <Loading ready={!isLoading}>
      {!isXl && !isInFrame && <MenuNav />}
      {uid && <SimulationBanner />}
      <main className={isCastPage ? "" : "pb-24 md:pb-16"}>
        <Suspense fallback={<Loading ready={false}>{null}</Loading>}>
          <Outlet />
        </Suspense>
      </main>
      <Toast.Provider placement="top end" />
      <InfoModal
        id="blockShot"
        title={t("match.blockShot.title", "Save Score")}
      >
        <p>
          <Trans i18nKey="match.blockShot.error">
            Unable to record the score.
            <br />
            The match must end in a penalty shootout.
            <br />
            Please indicate a winner.
          </Trans>
        </p>
      </InfoModal>
      <UploadImageModal />
      <LoginModalMemo />
    </Loading>
  );
};

export default MainPage;
