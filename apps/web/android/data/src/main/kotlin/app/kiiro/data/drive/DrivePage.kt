package app.kiiro.data.drive

import android.annotation.SuppressLint
import android.content.Context
import android.net.Uri
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.webkit.JavaScriptReplyProxy
import androidx.webkit.WebMessageCompat
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import app.kiiro.data.api.ApiException
import java.io.InputStream
import kotlinx.coroutines.CompletableDeferred

private const val HOST = "drive-engine.invalid"
private const val ORIGIN = "https://$HOST"
private const val SCRIPT = "/drive-engine.js"
private const val OUTDATED = "請先更新「Android System WebView」,才能使用 Google Drive"
private const val INTERRUPTED = "Google Drive 連線中斷,請再試一次"
private const val POLICY =
    "default-src 'none'; script-src 'self'; connect-src https://www.googleapis.com https://sheets.googleapis.com"
private const val DOCUMENT =
    "<!doctype html><meta charset=\"utf-8\"><meta http-equiv=\"Content-Security-Policy\" content=\"$POLICY\"><script src=\"$SCRIPT\" defer></script>"

@SuppressLint("SetJavaScriptEnabled", "RequiresFeature")
internal class DrivePage(context: Context, onEvent: (DrivePage, String) -> Unit, onGone: (DrivePage) -> Unit) {
    private val view: WebView
    private val proxy = CompletableDeferred<JavaScriptReplyProxy>()
    private val waiting = mutableMapOf<String, CompletableDeferred<String>>()

    init {
        if (WebViewCompat.getCurrentWebViewPackage(context) == null || !WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
            throw ApiException(0, OUTDATED)
        }
        view = WebView(context)
        view.settings.run {
            javaScriptEnabled = true
            allowContentAccess = false
            allowFileAccess = false
        }
        view.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest) = true

            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? =
                if (request.url.host == HOST) serve(context, request.url) else null

            override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
                onGone(this@DrivePage)
                return true
            }
        }
        WebViewCompat.addWebMessageListener(view, "kiiroBridge", setOf(ORIGIN)) { _, message, _, isMainFrame, reply ->
            val text = message.takeIf { it.type == WebMessageCompat.TYPE_STRING }?.data
            if (isMainFrame && text != null) {
                proxy.complete(reply)
                onEvent(this, text)
            }
        }
        view.resumeTimers()
        view.loadUrl("$ORIGIN/")
    }

    suspend fun send(message: String) {
        proxy.await().postMessage(message)
    }

    suspend fun ask(id: String, message: String): String {
        val answer = CompletableDeferred<String>()
        waiting[id] = answer
        try {
            send(message)
            return answer.await()
        } finally {
            waiting.remove(id)
        }
    }

    fun complete(id: String, body: String) {
        waiting[id]?.complete(body)
    }

    fun fail(id: String, error: ApiException) {
        waiting[id]?.completeExceptionally(error)
    }

    fun close() {
        val error = ApiException(0, INTERRUPTED)
        proxy.completeExceptionally(error)
        waiting.values.toList().forEach { it.completeExceptionally(error) }
        view.destroy()
    }

    private fun serve(context: Context, url: Uri) = when (url.path) {
        "/" -> respond("text/html", DOCUMENT.byteInputStream())
        SCRIPT -> respond("text/javascript", context.assets.open("public$SCRIPT"))
        else -> WebResourceResponse("text/plain", "utf-8", 404, "Not Found", emptyMap(), "".byteInputStream())
    }

    private fun respond(type: String, body: InputStream) = WebResourceResponse(type, "utf-8", body)
}
