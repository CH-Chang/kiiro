package app.kiiro.data.update

import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.provider.Settings
import androidx.core.content.FileProvider
import androidx.core.net.toUri
import app.kiiro.data.KiiroException
import dagger.hilt.android.qualifiers.ApplicationContext
import java.io.File
import javax.inject.Inject

private const val APK = "application/vnd.android.package-archive"

class UpdateInstaller @Inject constructor(@ApplicationContext private val context: Context) {
    val isAllowed get() = context.packageManager.canRequestPackageInstalls()

    val permissionIntent get() = Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, "package:${context.packageName}".toUri())

    fun install(file: File) {
        if (!isAllowed) throw KiiroException("需要允許安裝未知來源的應用程式")
        val uri = FileProvider.getUriForFile(context, "${context.packageName}.fileprovider", file)
        val intent = Intent(Intent.ACTION_VIEW)
            .setDataAndType(uri, APK)
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
        try {
            context.startActivity(intent)
        } catch (_: ActivityNotFoundException) {
            throw KiiroException("無法開啟安裝程式")
        }
    }
}
