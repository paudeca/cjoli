import { isRunningInExpoGo } from "expo";

const CHANNEL = "matches"; // same name on the server
const getTopic = (teamId: number) => `team-${teamId}`;

// the server sends the start and the final score of a match to the topic of each team
export const followTeams = async (teamIds: number[], oldIds: number[] = []) => {
  // Expo Go has no push on Android
  if (isRunningInExpoGo()) return;
  try {
    const Notifications = await import("expo-notifications");
    // also shown while the app is open
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
    if (teamIds.length > 0) {
      // Android asks for the permission only once a channel exists
      await Notifications.setNotificationChannelAsync(CHANNEL, {
        name: "Matchs de mon équipe",
        importance: Notifications.AndroidImportance.HIGH,
      });
      await Notifications.requestPermissionsAsync();
    }
    await Promise.all([
      ...teamIds.map((id) =>
        Notifications.subscribeToTopicAsync(getTopic(id)),
      ),
      ...oldIds
        .filter((id) => !teamIds.includes(id))
        .map((id) => Notifications.unsubscribeFromTopicAsync(getTopic(id))),
    ]);
  } catch (error) {
    console.warn("Notifications not updated", error);
  }
};
