package app.kiiro.data.update

import android.content.Context
import app.kiiro.data.KiiroException
import dagger.hilt.android.qualifiers.ApplicationContext
import java.io.File
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URI
import java.net.URL
import javax.inject.Inject
import kotlin.time.Duration.Companion.milliseconds
import kotlin.time.TimeSource
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.FlowCollector
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.flowOn

private const val CONNECT_TIMEOUT = 15_000
private const val READ_TIMEOUT = 30_000
private const val MAX_REDIRECTS = 5
private const val BUFFER_SIZE = 32 * 1024
private val progressInterval = 100.milliseconds

sealed interface Download {
    data class Progress(val received: Long, val total: Long) : Download
    data class Ready(val file: File) : Download
}

fun isAllowedUpdateUrl(value: String): Boolean {
    val uri = try {
        URI.create(value)
    } catch (_: IllegalArgumentException) {
        return false
    }
    val host = uri.host?.lowercase() ?: return false
    return uri.scheme.equals("https", ignoreCase = true) &&
        (host == "github.com" || host.endsWith(".github.com") || host.endsWith(".githubusercontent.com"))
}

class UpdateDownloader @Inject constructor(@ApplicationContext private val context: Context) {
    fun download(url: String): Flow<Download> = flow<Download> {
        val directory = File(context.cacheDir, "updates")
        directory.deleteRecursively()
        if (!directory.mkdirs()) throw IOException("Cannot create update directory")
        val target = File(directory, "update.apk")
        val connection = connect(url)
        try {
            receive(connection, target)
        } finally {
            connection.disconnect()
        }
        emit(Download.Ready(target))
    }.flowOn(Dispatchers.IO).catch { error ->
        throw if (error is IOException) KiiroException("下載更新失敗,請稍後再試") else error
    }

    private suspend fun FlowCollector<Download>.receive(connection: HttpURLConnection, target: File) {
        val part = File(target.path + ".part")
        val total = connection.contentLengthLong
        var received = 0L
        var reported = TimeSource.Monotonic.markNow()
        connection.inputStream.use { input ->
            part.outputStream().use { output ->
                val buffer = ByteArray(BUFFER_SIZE)
                while (true) {
                    val count = input.read(buffer)
                    if (count < 0) break
                    output.write(buffer, 0, count)
                    received += count
                    if (reported.elapsedNow() >= progressInterval) {
                        emit(Download.Progress(received, total))
                        reported = TimeSource.Monotonic.markNow()
                    }
                }
            }
        }
        if (total >= 0 && received != total) throw IOException("Incomplete update file")
        emit(Download.Progress(received, total))
        if (!part.renameTo(target)) throw IOException("Cannot finalize update file")
    }

    private fun connect(initialUrl: String): HttpURLConnection {
        var current = initialUrl
        repeat(MAX_REDIRECTS + 1) {
            if (!isAllowedUpdateUrl(current)) throw IOException("Disallowed update URL")
            val connection = URL(current).openConnection() as HttpURLConnection
            connection.instanceFollowRedirects = false
            connection.connectTimeout = CONNECT_TIMEOUT
            connection.readTimeout = READ_TIMEOUT
            connection.setRequestProperty("User-Agent", "KIIRO-Android")
            val code = connection.responseCode
            if (code in 200..299) return connection
            val location = connection.getHeaderField("Location")
            connection.disconnect()
            if (code !in 300..399 || location.isNullOrEmpty()) throw IOException("HTTP $code")
            current = resolve(current, location)
        }
        throw IOException("Too many redirects")
    }

    private fun resolve(current: String, location: String) = try {
        URI.create(current).resolve(location).toString()
    } catch (error: IllegalArgumentException) {
        throw IOException("Invalid redirect location", error)
    }
}
