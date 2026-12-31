import { useLocalSearchParams } from "expo-router";
import ChatView from "../../ChatView";
import { t } from "../../i18n";
import RankingPage from "../../RankingPage";

const ChatScreen = () => {
  const { uid } = useLocalSearchParams<{ uid: string }>();
  return (
    <RankingPage uid={uid} title={t("assistant")} isFixed isAlwaysReal>
      {({ ranking, myTeamId }) => (
        <ChatView ranking={ranking} myTeamId={myTeamId} />
      )}
    </RankingPage>
  );
};

export default ChatScreen;
