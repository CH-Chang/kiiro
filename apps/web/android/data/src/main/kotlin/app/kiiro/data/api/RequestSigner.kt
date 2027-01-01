package app.kiiro.data.api

import java.security.MessageDigest
import javax.crypto.Mac
import javax.crypto.spec.SecretKeySpec

private const val ALGORITHM = "HmacSHA256"

internal fun signRequest(signingKey: String, path: String, date: String, nonce: String, body: ByteArray): String {
    val digest = MessageDigest.getInstance("SHA-256").digest(body).toHexString()
    val request = listOf("KIIRO-HMAC-SHA256", "POST", path, date, nonce, digest).joinToString("\n")
    val mac = Mac.getInstance(ALGORITHM).apply { init(SecretKeySpec(signingKey.encodeToByteArray(), ALGORITHM)) }
    return mac.doFinal(request.encodeToByteArray()).toHexString()
}
