package app.kiiro.data.update

import android.content.Context
import android.os.SystemClock
import app.kiiro.data.KiiroException
import dagger.hilt.android.qualifiers.ApplicationContext
import javax.inject.Inject
import javax.inject.Singleton
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow

private const val CHECK_INTERVAL = 15 * 60_000L
private val retryDelays = listOf(0L, 3_000L, 10_000L, 30_000L)

@Singleton
class AppUpdates @Inject constructor(@ApplicationContext context: Context, private val releases: Releases) {
    private val offered = MutableStateFlow<AppUpdate?>(null)
    private var checkedAt: Long? = null
    private var postponed: String? = null

    val currentVersion = context.packageManager.getPackageInfo(context.packageName, 0).versionName.orEmpty()
    val offer = offered.asStateFlow()

    suspend fun check(): Boolean {
        val update = find() ?: return false
        offered.value = update
        return true
    }

    suspend fun checkOnOpen() {
        if (checkedAt?.let { SystemClock.elapsedRealtime() - it < CHECK_INTERVAL } == true) return
        for (wait in retryDelays) {
            delay(wait)
            try {
                val update = find()
                if (update != null && update.version != postponed) offered.value = update
                return
            } catch (_: KiiroException) {
                continue
            }
        }
    }

    private suspend fun find(): AppUpdate? {
        val update = releases.findUpdate(currentVersion)
        checkedAt = SystemClock.elapsedRealtime()
        return update
    }

    fun dismiss() {
        postponed = offered.value?.version
        offered.value = null
    }
}
