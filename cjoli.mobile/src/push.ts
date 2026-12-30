import { isRunningInExpoGo } from "expo";
import type { NotificationResponse } from "expo-notifications";
import { plural, type Reminder } from "./forecasts";

// same names on the server
const CHANNEL = "matches";
const PHOTO_CHANNEL = "photos";
// only on the phone
const FORECAST_CHANNEL = "forecasts";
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
      await Notifications.setNotificationChannelAsync(PHOTO_CHANNEL, {
        name: "Nouvelles photos",
        // silent: an admin validates many photos in a row
        importance: Notifications.AndroidImportance.LOW,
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

const cancelScheduled = async (prefix: string) => {
  const Notifications = await import("expo-notifications");
  const all = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    all
      .filter(({ identifier }) => identifier.startsWith(prefix))
      .map(({ identifier }) =>
        Notifications.cancelScheduledNotificationAsync(identifier),
      ),
  );
};

// one after the other: two quick changes must not mix their reminders
let last = Promise.resolve();
const enqueue = (update: () => Promise<void>) => {
  if (isRunningInExpoGo()) return;
  last = last
    .then(update)
    .catch((error) => console.warn("Reminders not updated", error));
};

export const cancelReminders = () => enqueue(() => cancelScheduled("forecast-"));

// kept by the phone, which knows the missing forecasts: the server sends nothing
export const setReminders = (uid: string, reminders: Reminder[]) =>
  enqueue(async () => {
    const Notifications = await import("expo-notifications");
    await cancelScheduled(`forecast-${uid}-`);
    if (reminders.length == 0) return;
    await Notifications.setNotificationChannelAsync(FORECAST_CHANNEL, {
      name: "Rappel des pronostics",
      importance: Notifications.AndroidImportance.DEFAULT,
    });
    await Notifications.requestPermissionsAsync();
    for (const { day, date, count } of reminders) {
      await Notifications.scheduleNotificationAsync({
        identifier: `forecast-${uid}-${day}`,
        content: {
          title: "Vos pronostics",
          body: `Encore ${plural(count, "match")} à remplir aujourd'hui`,
          data: { path: `${uid}/forecast` },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date,
          channelId: FORECAST_CHANNEL,
        },
      });
    }
  });

// the server gives the page of each notification
export const listenTaps = async (openPage: (path: string) => void) => {
  if (isRunningInExpoGo()) return;
  try {
    const Notifications = await import("expo-notifications");
    const open = (response: NotificationResponse | null) => {
      const path = response?.notification.request.content.data?.path;
      if (typeof path != "string") return;
      Notifications.clearLastNotificationResponse();
      openPage(path);
    };
    Notifications.addNotificationResponseReceivedListener(open);
    // the tap which started the app
    open(Notifications.getLastNotificationResponse());
  } catch (error) {
    console.warn("Taps on notifications not followed", error);
  }
};
