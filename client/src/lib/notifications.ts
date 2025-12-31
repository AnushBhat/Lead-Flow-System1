import config from "@/config";

export async function requestNotificationPermission(): Promise<boolean> {
  if (!("Notification" in window)) {
    console.log("Browser doesn't support notifications");
    return false;
  }

  if (Notification.permission === "granted") {
    return true;
  }

  if (Notification.permission !== "denied" && config.notifications.requestPermission) {
    const permission = await Notification.requestPermission();
    return permission === "granted";
  }

  return false;
}

export function sendNotification(title: string, options?: NotificationOptions) {
  if (!config.notifications.enabled) {
    return;
  }

  if (Notification.permission === "granted") {
    new Notification(title, {
      icon: config.reminders.notificationIcon,
      ...options,
    });
  }
}

export function sendFollowUpReminder(count: number) {
  if (!config.reminders.enabled) {
    return;
  }

  sendNotification(config.reminders.notificationTitle, {
    body: config.messages.followUpDue(count),
    tag: "leads-follow-up",
  });
}
