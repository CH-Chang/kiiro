import { App } from '@capacitor/app';
import { todayInTaipei } from '@kiiro/core';
import { useEffect } from 'react';
import { useOwnedCards } from '../../shared/queries.js';
import { upcomingReminders } from './registrations.js';
import { scheduleReminders } from './schedule-reminders.js';

export default function RegistrationReminders() {
  const { data: cards } = useOwnedCards();
  useEffect(() => {
    if (!cards) return;
    const refresh = () => void scheduleReminders(upcomingReminders(cards, todayInTaipei()));
    refresh();
    const resumed = App.addListener('resume', refresh);
    return () => void resumed.then((listener) => listener.remove());
  }, [cards]);
  useEffect(() => () => void scheduleReminders([]), []);
  return null;
}
