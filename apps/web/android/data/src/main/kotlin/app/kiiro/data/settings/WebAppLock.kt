package app.kiiro.data.settings

import android.annotation.SuppressLint
import android.content.Context
import android.webkit.WebView
import android.webkit.WebViewClient
import dagger.hilt.android.qualifiers.ApplicationContext
import java.io.File
import javax.inject.Inject
import kotlin.coroutines.resume
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withContext
import kotlinx.serialization.Serializable
import kotlinx.serialization.SerializationException
import kotlinx.serialization.json.Json

private const val ORIGIN = "https://localhost/"
private const val READ_LOCK = "localStorage.getItem('kiiro:app-lock')"

@Serializable
private data class WebLockState(val enabled: Boolean = false, val allowScreenshots: Boolean? = null)

@Serializable
private data class WebLock(val state: WebLockState = WebLockState())

class WebAppLock @Inject constructor(@ApplicationContext private val context: Context, private val json: Json) {
    suspend fun read(): AppLock {
        if (!File(context.dataDir, "app_webview").exists()) return AppLock()
        return parse(withContext(Dispatchers.Main) { readStorage() })
    }

    private fun parse(result: String): AppLock = try {
        val stored = json.decodeFromString<String?>(result)
        val state = stored?.let { json.decodeFromString<WebLock>(it).state } ?: WebLockState()
        AppLock(state.enabled, state.allowScreenshots ?: !state.enabled)
    } catch (_: SerializationException) {
        AppLock()
    }

    @SuppressLint("SetJavaScriptEnabled")
    private suspend fun readStorage(): String {
        val view = WebView(context)
        try {
            return suspendCancellableCoroutine { continuation ->
                view.settings.javaScriptEnabled = true
                view.settings.domStorageEnabled = true
                view.webViewClient = object : WebViewClient() {
                    override fun onPageFinished(page: WebView, url: String) = page.evaluateJavascript(READ_LOCK) { result ->
                        if (continuation.isActive) continuation.resume(result)
                    }
                }
                view.loadDataWithBaseURL(ORIGIN, "<!doctype html>", "text/html", "utf-8", null)
            }
        } finally {
            view.destroy()
        }
    }
}
