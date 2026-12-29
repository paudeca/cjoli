import { Button, Toast } from "@heroui/react";
import { Outlet, useLocation } from "react-router-dom";
import Loading from "../components/Loading";
import MenuNav from "./menu/MenuNav";
import SimulationBanner from "./menu/SimulationBanner";
import { Suspense, useEffect, useMemo } from "react";
import { useUser } from "../hooks/useUser";
import { useCJoli } from "../hooks/useCJoli";
import { useDay } from "../hooks/useDay";
import useUid from "../hooks/useUid";
import ChatButton from "./home/button/ChatButton";
import ButtonFixed from "../components/ButtonFixed";
import { Trans, useTranslation } from "react-i18next";
import dayjs from "dayjs";
import { useQuery } from "@tanstack/react-query";
import relativeTime from "dayjs/plugin/relativeTime";
import localizedFormat from "dayjs/plugin/localizedFormat";
import duration from "dayjs/plugin/duration";
import { useApi } from "../hooks/useApi";
import ScrollButton from "./home/button/ScrollButton";
import { ArrowDown, ArrowUp, Image } from "react-bootstrap-icons";
import { useLogger } from "../hooks/useLogger";
import { useTeamTheme } from "../hooks/useTeamTheme";
import InfoModal from "../components/InfoModal";
import ImageModal from "../modals/ImageModal";
import UploadImageModal from "../modals/UploadImageModal";
import { useModal } from "../hooks/useModal";
import useScreenSize from "../hooks/useScreenSize";
import LoginModalMemo from "../modals/LoginModal";

dayjs.extend(relativeTime);
dayjs.extend(localizedFormat);
dayjs.extend(duration);

let init = false;

const MainPage = () => {
  const logger = useLogger();
  const {
    selectTourney,
    matches,
    theme: { primary, secondary },
    teams,
    setColor,
    isHomePage,
    isCastPage,
    isXl,
  } = useCJoli();
  const { daySelected } = useDay();
  const uid = useUid();
  const { pathname } = useLocation();
  const isOnChat = pathname.endsWith("chat");
  const { i18n } = useTranslation();
  const { userConfig } = useUser();
  const { getUser, getTourneys, getShareRights } = useApi();
  const location = useLocation();
  const { t } = useTranslation();
  useTeamTheme(primary, secondary);
  const { isMobile, isInFrame } = useScreenSize();

  useQuery(getUser());
  useQuery(getShareRights(uid));

  const { isLoading, data: tourneys } = useQuery(getTourneys({}));

  useEffect(() => {
    uid && tourneys && selectTourney(tourneys.find((t) => t.uid === uid)!);
  }, [uid, tourneys, selectTourney]);

  useEffect(() => {
    const team = teams?.find((t) => t.id == userConfig.favoriteTeamId);
    if (team) {
      setColor(
        team.datas?.primaryColor ?? team.primaryColor ?? "#2b2937f2", //"#202644",
        team.datas?.secondaryColor ?? team.secondaryColor ?? "#952721", //"#932829",
      );
    }
  }, [teams, userConfig.favoriteTeamId, setColor]);

  useEffect(() => {
    if (!init) {
      logger.info("Start Application CJoli");
      init = true;
    }
  }, [logger]);

  dayjs.locale(i18n.resolvedLanguage);

  // matches are sorted by time
  const nextMatch = useMemo(
    () =>
      matches.find(
        (m) => !m.done && dayjs(m.time).format("YYYY-MM-DD") == daySelected,
      ),
    [matches, daySelected],
  );

  useEffect(() => {
    logger.info("Navigation", location.pathname);
  }, [location.pathname, logger]);

  const { setShow: showUploadImage } = useModal("uploadImage");

  return (
    <Loading ready={!isLoading}>
      {!isXl && !isInFrame && <MenuNav />}
      {uid && <SimulationBanner />}
      <main className={isXl ? "cj-xl" : isCastPage ? "" : "pb-32 md:pb-16"}>
        <Suspense fallback={<Loading ready={false}>{null}</Loading>}>
          <Outlet />
        </Suspense>
      </main>
      {!isCastPage && !isInFrame && (
        <ButtonFixed>
          {isHomePage && (
            <ScrollButton
              to="ranking"
              icon={<ArrowUp />}
              down={false}
              label={t("menu.ranking", "Ranking")}
            />
          )}
          {isHomePage && nextMatch && (
            <ScrollButton
              to={`match-${nextMatch.id}`}
              icon={<ArrowDown />}
              down
              label={t("match.next", "Next match")}
            />
          )}
          {uid && (
            <Button
              variant="secondary"
              isIconOnly={isMobile}
              aria-label={t("gallery.sendPhoto", "Send your photo")}
              className="shadow-lg"
              onPress={() => showUploadImage(true)}
            >
              {!isMobile && t("gallery.sendPhoto", "Send your photo")}
              <Image />
            </Button>
          )}
          {uid && !isOnChat && !isMobile && <ChatButton />}
        </ButtonFixed>
      )}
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
      <ImageModal />
      <UploadImageModal />
      <LoginModalMemo />
    </Loading>
  );
};

export default MainPage;
