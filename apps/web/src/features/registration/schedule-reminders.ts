import { LocalNotifications } from '@capacitor/local-notifications';
import type { Reminder } from './registrations.js';

const channelId = 'registration';
let queue = Promise.resolve();

async function replaceReminders(reminders: Reminder[]) {
  const { notifications: pending } = await LocalNotifications.getPending();
  if (pending.length) await LocalNotifications.cancel({ notifications: pending });
  const notifications = reminders
    .map(({ id, date, title, body }) => ({
      id,
      title,
      body,
      channelId,
      isExactNotification: false,
      schedule: { at: new Date(`${date}T09:00:00+08:00`), allowWhileIdle: true },
    }))
    .filter(({ schedule }) => schedule.at.getTime() > Date.now());
  if (!notifications.length || (await LocalNotifications.checkPermissions()).display !== 'granted') return;
  await LocalNotifications.createChannel({ id: channelId, name: '登錄提醒', importance: 3 });
  await LocalNotifications.schedule({ notifications });
}

export function scheduleReminders(reminders: Reminder[]) {
  queue = queue.then(() => replaceReminders(reminders)).catch(console.error);
  return queue;
}
