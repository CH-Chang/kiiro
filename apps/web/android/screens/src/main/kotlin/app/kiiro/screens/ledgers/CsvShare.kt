package app.kiiro.screens.ledgers

import android.content.ClipData
import android.content.Context
import android.content.Intent
import androidx.core.content.FileProvider
import app.kiiro.data.KiiroException
import app.kiiro.data.model.Entry
import java.io.File
import java.io.IOException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

private val unsafeCharacters = Regex("[\\\\/:*?\"<>|]")

internal fun toFileName(name: String) = name.replace(unsafeCharacters, "_")

suspend fun Context.shareCsv(name: String, entries: List<Entry>) {
    val file = withContext(Dispatchers.IO) {
        try {
            File(cacheDir, "exports").apply { mkdirs() }.resolve(toFileName(name)).apply { writeText("\uFEFF${toCsv(entries)}") }
        } catch (_: IOException) {
            throw KiiroException("無法匯出檔案,請確認裝置還有儲存空間")
        }
    }
    val uri = FileProvider.getUriForFile(this, "$packageName.fileprovider", file)
    val intent = Intent(Intent.ACTION_SEND)
        .setType("text/csv")
        .putExtra(Intent.EXTRA_STREAM, uri)
        .putExtra(Intent.EXTRA_TITLE, name)
        .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
    intent.clipData = ClipData.newRawUri(name, uri)
    startActivity(Intent.createChooser(intent, name))
}
