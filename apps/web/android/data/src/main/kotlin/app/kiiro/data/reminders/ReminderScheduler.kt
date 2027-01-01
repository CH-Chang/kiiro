package app.kiiro.data.reminders

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.content.edit
import dagger.hilt.android.qualifiers.ApplicationContext
import javax.inject.Inject
import javax.inject.Singleton
import kotlin.time.Clock
import kotlin.time.Instant
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import kotlinx.serialization.Serializable

private const val WEB_STORE = "NOTIFICATION_STORE"
private const val WEB_PUBLISHER = "com.capacitorjs.plugins.localnotifications.TimedNotificationPublisher"

@Serializable
data class Reminder(val id: Int, val date: String, val title: String, val body: String) {
    internal val time get() = Instant.parse("${date}T09:00:00+08:00").toEpochMilliseconds()
}

@Singleton
class ReminderScheduler @Inject constructor(@ApplicationContext private val context: Context) {
    private val mutex = Mutex()
    private val store = ReminderStore(context)

    suspend fun replace(reminders: List<Reminder>) = mutex.withLock {
        withContext(Dispatchers.IO) {
            cancelWebReminders()
            val alarms = ReminderAlarms(context)
            store.read().forEach(alarms::cancel)
            val now = Clock.System.now().toEpochMilliseconds()
            val upcoming = reminders.filter { it.time > now }
            store.write(upcoming)
            upcoming.forEach(alarms::set)
        }
    }

    suspend fun clear() = replace(emptyList())

    private fun cancelWebReminders() {
        val saved = context.getSharedPreferences(WEB_STORE, Context.MODE_PRIVATE)
        val ids = saved.all.keys.mapNotNull { it.toIntOrNull() }
        if (ids.isEmpty()) return
        val alarms = context.getSystemService(AlarmManager::class.java)
        val mutability = if (Build.VERSION.SDK_INT >= 31) PendingIntent.FLAG_MUTABLE else 0
        for (id in ids) {
            val intent = Intent().setClassName(context, WEB_PUBLISHER)
            val pending = PendingIntent.getBroadcast(context, id, intent, PendingIntent.FLAG_NO_CREATE or mutability) ?: continue
            alarms.cancel(pending)
            pending.cancel()
        }
        saved.edit(commit = true) { ids.forEach { remove(it.toString()) } }
    }
}
