package app.kiiro.screens.ledgers

import app.kiiro.data.KiiroException
import java.net.URI
import java.net.URISyntaxException

private val codePattern = Regex("[A-Z0-9]{1,32}", RegexOption.IGNORE_CASE)

fun inviteLink(server: String, code: String) = "$server/ledgers?invite=$code"

private fun parseUri(text: String) = try {
    URI(text).takeIf { it.scheme != null && it.host != null }
} catch (_: URISyntaxException) {
    null
}

fun readInvite(scanned: String, server: String): String {
    val text = scanned.trim()
    val uri = parseUri(text)
    val code = if (uri == null) text else uri.query.orEmpty().split('&').firstOrNull { it.startsWith("invite=") }?.substringAfter('=')
    if (code == null || !codePattern.matches(code)) throw KiiroException("這不是 KIIRO 的帳本邀請")
    if (uri != null && "${uri.scheme}://${uri.authority}".lowercase() != server) {
        throw KiiroException("這本帳本在另一個伺服器(${uri.authority}),請先更換連線方式")
    }
    return code.uppercase()
}
