package app.kiiro.data.session

import app.kiiro.data.KiiroException
import java.net.URI
import java.net.URISyntaxException

private val scheme = Regex("^[a-z][a-z\\d+.-]*://", RegexOption.IGNORE_CASE)

fun normalizeServerUrl(input: String): String {
    val text = input.trim()
    val uri = try {
        URI(if (scheme.containsMatchIn(text)) text else "https://$text")
    } catch (_: URISyntaxException) {
        throw KiiroException("網址格式不正確")
    }
    val host = uri.host
    if (host.isNullOrEmpty() || uri.userInfo != null) throw KiiroException("網址格式不正確")
    if (!uri.scheme.equals("https", ignoreCase = true)) throw KiiroException("為了保護帳目,只能連線到 https 網址")
    return if (uri.port in listOf(-1, 443)) "https://${host.lowercase()}" else "https://${host.lowercase()}:${uri.port}"
}
