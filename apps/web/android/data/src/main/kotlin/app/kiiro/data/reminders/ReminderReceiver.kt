package app.kiiro.data.reminders

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import app.kiiro.data.R
import app.kiiro.data.settings.AppInterface
import app.kiiro.data.settings.AppInterfaceStore

private const val CHANNEL = "registration"

class ReminderReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (AppInterfaceStore(context).choice != AppInterface.Native) return
        val store = ReminderStore(context)
        val reminders = store.read()
        when (intent.action) {
            Intent.ACTION_BOOT_COMPLETED -> reminders.forEach(ReminderAlarms(context)::set)
            REMINDER -> {
                val reminder = reminders.find { it.id == intent.getIntExtra(REMINDER, 0) } ?: return
                store.write(reminders - reminder)
                show(context, reminder)
            }
        }
    }

    private fun show(context: Context, reminder: Reminder) {
        val manager = context.getSystemService(NotificationManager::class.java)
        manager.createNotificationChannel(
            NotificationChannel(CHANNEL, context.getString(R.string.reminder_channel), NotificationManager.IMPORTANCE_DEFAULT),
        )
        val open = context.packageManager.getLaunchIntentForPackage(context.packageName)
            ?.let { PendingIntent.getActivity(context, reminder.id, it, PendingIntent.FLAG_IMMUTABLE) }
        manager.notify(
            reminder.id,
            Notification.Builder(context, CHANNEL)
                .setSmallIcon(R.drawable.ic_reminder)
                .setContentTitle(reminder.title)
                .setContentText(reminder.body)
                .setStyle(Notification.BigTextStyle().bigText(reminder.body))
                .setContentIntent(open)
                .setAutoCancel(true)
                .build(),
        )
    }
}
