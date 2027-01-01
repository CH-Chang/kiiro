package app.kiiro.data.settings

import android.content.Context
import androidx.core.content.edit
import dagger.hilt.android.qualifiers.ApplicationContext
import javax.inject.Inject
import javax.inject.Singleton
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow

private const val ENABLED = "enabled"
private const val ALLOW_SCREENSHOTS = "allow-screenshots"

data class AppLock(val enabled: Boolean = false, val allowScreenshots: Boolean = true)

@Singleton
class AppLockStore @Inject constructor(@ApplicationContext context: Context) {
    private val preferences = context.getSharedPreferences("app-lock", Context.MODE_PRIVATE)
    private val current = MutableStateFlow(read())

    val lock = current.asStateFlow()

    fun save(lock: AppLock) {
        preferences.edit(commit = true) {
            putBoolean(ENABLED, lock.enabled)
            putBoolean(ALLOW_SCREENSHOTS, lock.allowScreenshots)
        }
        current.value = lock
    }

    private fun read(): AppLock? {
        if (!preferences.contains(ENABLED)) return null
        return AppLock(preferences.getBoolean(ENABLED, false), preferences.getBoolean(ALLOW_SCREENSHOTS, true))
    }
}
