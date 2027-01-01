package app.kiiro.data.api

import app.kiiro.data.KiiroException
import app.kiiro.data.session.CredentialStore
import app.kiiro.data.session.Credentials
import io.ktor.client.HttpClient
import io.ktor.client.request.HttpRequestBuilder
import io.ktor.client.request.header
import io.ktor.client.request.request
import io.ktor.client.request.setBody
import io.ktor.client.statement.bodyAsText
import io.ktor.http.ContentType
import io.ktor.http.HttpHeaders
import io.ktor.http.HttpMethod
import io.ktor.http.content.ByteArrayContent
import io.ktor.http.encodedPath
import io.ktor.http.isSuccess
import io.ktor.http.takeFrom
import java.io.IOException
import java.util.UUID
import javax.inject.Inject
import javax.inject.Singleton
import kotlin.time.Clock
import kotlin.time.Duration
import kotlin.time.Instant
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.serialization.Serializable
import kotlinx.serialization.SerializationException
import kotlinx.serialization.json.Json

private const val OFFLINE = "無法連線,請檢查網路後重試"
private const val FAILED = "系統發生錯誤,請稍後再試"

class ApiException(val status: Int, message: String, internal val serverTime: Long? = null) : KiiroException(message) {
    val isSignedOut get() = status == 401 || status == 403
}

@Serializable
private data class Failure(val message: String? = null, val serverTime: Long? = null)

@Singleton
class ApiClient @Inject constructor(
    private val http: HttpClient,
    private val credentials: CredentialStore,
    private val json: Json,
) {
    private val running = MutableStateFlow(0)
    private var clockOffset = Duration.ZERO

    val activity = running.asStateFlow()
    val rejections = MutableSharedFlow<Unit>(extraBufferCapacity = 1)

    suspend fun get(server: String, path: String) = send(server, path) { method = HttpMethod.Get }

    suspend fun post(server: String, path: String, body: String) = send(server, path) { json(body.encodeToByteArray()) }

    suspend fun call(path: String, arguments: String): String {
        val current = credentials.read() ?: throw ApiException(401, "請先登入")
        return try {
            signed(current, path, arguments)
        } catch (error: ApiException) {
            val serverTime = error.serverTime
            if (serverTime == null) {
                if (error.status == 401) rejections.tryEmit(Unit)
                throw error
            }
            clockOffset = Instant.fromEpochMilliseconds(serverTime) - Clock.System.now()
            signed(current, path, arguments)
        }
    }

    private suspend fun signed(current: Credentials, path: String, arguments: String): String {
        val body = arguments.encodeToByteArray()
        val date = Instant.fromEpochMilliseconds((Clock.System.now() + clockOffset).toEpochMilliseconds()).toString()
        val nonce = UUID.randomUUID().toString()
        return send(current.server, path) {
            json(body)
            header("X-Date", date)
            header("X-Nonce", nonce)
            header("X-Signature", signRequest(current.signingKey, url.encodedPath, date, nonce, body))
            current.token?.let { header(HttpHeaders.Authorization, "Bearer $it") }
        }
    }

    private fun HttpRequestBuilder.json(body: ByteArray) {
        method = HttpMethod.Post
        setBody(ByteArrayContent(body, ContentType.Application.Json))
    }

    internal suspend fun <T> track(work: suspend () -> T): T {
        running.update { it + 1 }
        try {
            return work()
        } finally {
            running.update { it - 1 }
        }
    }

    private suspend fun send(server: String, path: String, configure: HttpRequestBuilder.() -> Unit): String = track {
        try {
            val response = http.request {
                url.takeFrom("$server/api/$path")
                configure()
            }
            val text = response.bodyAsText()
            if (response.status.isSuccess()) return@track text
            val failure = failureFrom(text)
            throw ApiException(response.status.value, failure.message ?: FAILED, failure.serverTime)
        } catch (error: IOException) {
            throw ApiException(0, OFFLINE)
        }
    }

    private fun failureFrom(text: String) = try {
        json.decodeFromString<Failure>(text)
    } catch (_: SerializationException) {
        Failure()
    }
}
