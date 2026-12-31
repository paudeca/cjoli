import { isRunningInExpoGo } from "expo";
import type { NotificationResponse } from "expo-notifications";
import type { Reminder } from "./forecasts";
import { language, t } from "./i18n";
import { getTopics, parseTopics, type Alerts } from "./myTeams";
import { readFile, writeFile } from "./storage";

// same names on the server
const CHANNEL = "matches";
const PHOTO_CHANNEL = "photos";
const GOAL_CHANNEL = "goals";
const QUIET_GOAL_CHANNEL = "goals-quiet";
// only on the phone
const FORECAST_CHANNEL = "forecasts";
const TOPICS_FILE = "topics.txt";

// one after the other: two quick changes must not mix their topics or their reminders
let last = Promise.resolve();
const enqueue = (update: () => Promise<void>) => {
  // Expo Go has no push on Android
  if (isRunningInExpoGo()) return;
  last = last
    .then(update)
    .catch((error) => console.warn("Notifications not updated", error));
};

// the server sends the news of a match to the topics of each team, in each language
export const followTeams = (teamIds: number[], alerts: Alerts) =>
  enqueue(async () => {
    const topics = getTopics(teamIds, language, alerts);
    // the first versions of the app did not keep them
    const file = readFile(TOPICS_FILE) ?? getTopics(teamIds, "fr").join("\n");
    const oldTopics = parseTopics(file).filter(
      (topic) => !topics.includes(topic),
    );
    // kept before the changes: after a failure, the next start leaves the old ones
    writeFile(TOPICS_FILE, [...topics, ...oldTopics].join("\n"));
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
    if (topics.length > 0) {
      // Android asks for the permission only once a channel exists
      await Notifications.setNotificationChannelAsync(CHANNEL, {
        name: t("matchChannel"),
        importance: Notifications.AndroidImportance.HIGH,
      });
      await Notifications.setNotificationChannelAsync(PHOTO_CHANNEL, {
        name: t("photoChannel"),
        // silent: an admin validates many photos in a row
        importance: Notifications.AndroidImportance.LOW,
      });
      if (alerts.goals) {
        await Notifications.setNotificationChannelAsync(GOAL_CHANNEL, {
          name: t("goalChannel"),
          importance: Notifications.AndroidImportance.HIGH,
        });
        await Notifications.setNotificationChannelAsync(QUIET_GOAL_CHANNEL, {
          name: t("quietGoalChannel"),
          importance: Notifications.AndroidImportance.LOW,
        });
      }
      await Notifications.requestPermissionsAsync();
    }
    await Promise.all([
      ...topics.map((topic) => Notifications.subscribeToTopicAsync(topic)),
      ...oldTopics.map((topic) =>
        Notifications.unsubscribeFromTopicAsync(topic),
      ),
    ]);
    writeFile(TOPICS_FILE, topics.join("\n"));
  });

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

export const cancelReminders = () =>
  enqueue(() => cancelScheduled("forecast-"));

// kept by the phone, which knows the missing forecasts: the server sends nothing
export const setReminders = (uid: string, reminders: Reminder[]) =>
  enqueue(async () => {
    const Notifications = await import("expo-notifications");
    await cancelScheduled(`forecast-${uid}-`);
    if (reminders.length == 0) return;
    await Notifications.setNotificationChannelAsync(FORECAST_CHANNEL, {
      name: t("forecastChannel"),
      importance: Notifications.AndroidImportance.DEFAULT,
    });
    await Notifications.requestPermissionsAsync();
    for (const { day, date, count } of reminders) {
      await Notifications.scheduleNotificationAsync({
        identifier: `forecast-${uid}-${day}`,
        content: {
          title: t("yourForecasts"),
          body: t("toFillToday", { count }),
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
