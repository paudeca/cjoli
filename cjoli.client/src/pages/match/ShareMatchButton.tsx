import { Button } from "@heroui/react";
import dayjs from "dayjs";
import { Share } from "react-bootstrap-icons";
import { Trans, useTranslation } from "react-i18next";
import { useCJoli } from "../../hooks/useCJoli";
import useScreenSize from "../../hooks/useScreenSize";
import { Match } from "../../models";
import { getSheetScore, isLiveMatch } from "./matchSheet";

// opens the share menu of the phone, same text as in the app
const ShareMatchButton = ({ match }: { match: Match }) => {
  const { getTeamInfo, tourney } = useCJoli();
  const { isMobile } = useScreenSize();
  const { t } = useTranslation();
  // not in every browser
  if (!isMobile || !("share" in navigator)) return null;

  const getText = () => {
    const [nameA, nameB] = [match.positionIdA, match.positionIdB].map(
      (positionId) => getTeamInfo(positionId, undefined, false).name,
    );
    const isLive = isLiveMatch(match);
    if (!match.done && !isLive) {
      return `${nameA} - ${nameB}, ${dayjs(match.time).format("L LT")}`;
    }
    const { scoreA, scoreB } = match.done ? match : getSheetScore(match);
    const score = `${nameA} ${scoreA} - ${scoreB} ${nameB}`;
    return isLive ? `${t("match.live", "Live")} : ${score}` : score;
  };
  return (
    <Button
      variant="outline"
      onPress={() =>
        navigator
          .share({
            text: `${getText()}\n${tourney?.name}`,
            url: window.location.origin + window.location.pathname,
          })
          // the menu closed without sharing
          .catch(() => {})
      }
    >
      <Share /> <Trans i18nKey="button.share">Share</Trans>
    </Button>
  );
};

export default ShareMatchButton;
