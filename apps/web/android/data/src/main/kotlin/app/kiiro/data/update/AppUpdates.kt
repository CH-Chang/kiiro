package app.kiiro.data.update

import android.content.Context
import app.kiiro.data.KiiroException
import dagger.hilt.android.qualifiers.ApplicationContext
import javax.inject.Inject
import javax.inject.Singleton
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow

@Singleton
class AppUpdates @Inject constructor(@ApplicationContext context: Context, private val releases: Releases) {
    private val offered = MutableStateFlow<AppUpdate?>(null)
    private var checkedOnStart = false

    val currentVersion = context.packageManager.getPackageInfo(context.packageName, 0).versionName.orEmpty()
    val offer = offered.asStateFlow()

    suspend fun check(): Boolean {
        val update = releases.findUpdate(currentVersion) ?: return false
        offered.value = update
        return true
    }

    suspend fun checkOnStart() {
        if (checkedOnStart) return
        checkedOnStart = true
        try {
            check()
        } catch (_: KiiroException) {
            return
        }
    }

    fun dismiss() {
        offered.value = null
    }
}
