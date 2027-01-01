package app.kiiro.data.reminders

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import androidx.core.content.edit
import kotlinx.serialization.SerializationException
import kotlinx.serialization.json.Json

internal const val REMINDER = "app.kiiro.ledger.REMINDER"

internal class ReminderAlarms(private val context: Context) {
    private val alarms = context.getSystemService(AlarmManager::class.java)

    fun set(reminder: Reminder) = alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, reminder.time, pending(reminder))

    fun cancel(reminder: Reminder) = alarms.cancel(pending(reminder))

    private fun pending(reminder: Reminder) = PendingIntent.getBroadcast(
        context,
        reminder.id,
        Intent(context, ReminderReceiver::class.java).setAction(REMINDER).putExtra(REMINDER, reminder.id),
        PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
    )
}

internal class ReminderStore(context: Context) {
    private val preferences = context.getSharedPreferences("registration-reminders", Context.MODE_PRIVATE)

    fun read(): List<Reminder> = try {
        preferences.getString("reminders", null)?.let { Json.decodeFromString<List<Reminder>>(it) }.orEmpty()
    } catch (_: SerializationException) {
        emptyList()
    }

    fun write(reminders: List<Reminder>) = preferences.edit(commit = true) { putString("reminders", Json.encodeToString(reminders)) }
}
