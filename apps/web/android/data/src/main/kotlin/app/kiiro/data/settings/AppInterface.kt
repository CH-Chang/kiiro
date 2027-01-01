package app.kiiro.data.settings

import android.app.Activity
import android.content.Context
import android.content.Intent
import androidx.core.content.edit
import dagger.hilt.android.qualifiers.ApplicationContext
import javax.inject.Inject

private const val KEY = "interface"

enum class AppInterface { Native, Web }

class AppInterfaceStore @Inject constructor(@ApplicationContext context: Context) {
    private val preferences = context.getSharedPreferences("app-interface", Context.MODE_PRIVATE)

    val choice get() = preferences.getString(KEY, null)?.let(AppInterface::valueOf)

    fun switchTo(target: AppInterface, activity: Activity) {
        preferences.edit(commit = true) { putString(KEY, target.name) }
        val launcher = checkNotNull(activity.packageManager.getLaunchIntentForPackage(activity.packageName))
        activity.startActivity(launcher.addFlags(Intent.FLAG_ACTIVITY_CLEAR_TASK))
    }
}
