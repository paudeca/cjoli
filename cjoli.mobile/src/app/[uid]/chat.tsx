import { useLocalSearchParams } from "expo-router";
import ChatView from "../../ChatView";
import RankingPage from "../../RankingPage";

const ChatScreen = () => {
  const { uid } = useLocalSearchParams<{ uid: string }>();
  return (
    <RankingPage uid={uid} title="Assistant" isFixed>
      {({ ranking, myTeamId }) => (
        <ChatView ranking={ranking} myTeamId={myTeamId} />
      )}
    </RankingPage>
  );
};

export default ChatScreen;
