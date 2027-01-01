package app.kiiro.data.session

import app.kiiro.data.api.ApiClient
import app.kiiro.data.api.ApiException
import app.kiiro.data.api.Gateway
import app.kiiro.data.model.User
import app.kiiro.data.settings.SettingsStore
import javax.inject.Inject
import javax.inject.Singleton
import kotlin.time.Clock
import kotlin.time.Duration.Companion.hours
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.launch
import kotlinx.serialization.SerializationException
import kotlinx.serialization.json.JsonPrimitive
import app.kiiro.data.KiiroException
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json

private val renewAfter = 24.hours

sealed interface Session {
    data object Restoring : Session
    data object SignedOut : Session
    data class Failed(val error: ApiException) : Session
    data class SignedIn(val user: User, val server: String) : Session
}

@Serializable
data class SecondFactor(val token: String)

@Serializable
private data class SignInRequest(
    val credential: String,
    val bearer: Boolean,
    val secondFactor: Boolean,
    val passkey: Boolean,
)

@Serializable
private data class CodeAnswer(val token: String, val code: String)

@Serializable
internal data class IssuedSession(
    val user: User? = null,
    val signingKey: String? = null,
    val token: String? = null,
    val secondFactor: SecondFactor? = null,
)

@Serializable
private data class ServerHealth(val ok: Boolean = false)

@Serializable
private data class ServerConfig(val googleClientId: String? = null)

@Singleton
class SessionRepository @Inject constructor(
    private val api: ApiClient,
    private val gateway: Gateway,
    private val credentials: CredentialStore,
    private val google: GoogleSignIn,
    private val settings: SettingsStore,
    private val json: Json,
    scope: CoroutineScope,
) {
    private val current = MutableStateFlow<Session>(Session.Restoring)

    val session = current.asStateFlow()

    init {
        scope.launch { api.rejections.collect { if (current.value is Session.SignedIn) current.value = Session.SignedOut } }
    }

    suspend fun restore() {
        current.value = Session.Restoring
        val stored = credentials.read()
        if (stored == null) {
            current.value = Session.SignedOut
            return
        }
        try {
            val user = gateway.fetch<User>("users/profile")
            renew(stored)
            current.value = Session.SignedIn(user, stored.server)
        } catch (error: ApiException) {
            current.value = if (error.isSignedOut) Session.SignedOut else Session.Failed(error)
        }
    }

    suspend fun clientId(server: String): String {
        val config = json.decodeFromString<ServerConfig?>(api.get(server, "config"))
        return config?.googleClientId ?: throw ApiException(0, "伺服器尚未設定 Google 登入")
    }

    suspend fun signIn(server: String, credential: String): SecondFactor? {
        val request = SignInRequest(credential, bearer = true, secondFactor = true, passkey = false)
        val issued = json.decodeFromString<IssuedSession>(api.post(server, "session", json.encodeToString(request)))
        issued.secondFactor?.let { return it }
        open(server, issued)
        return null
    }

    suspend fun verify(server: String, secondFactor: SecondFactor, code: String) {
        val answer = json.encodeToString(CodeAnswer(secondFactor.token, code))
        open(server, json.decodeFromString(api.post(server, "session/verify", answer)))
    }

    suspend fun rename(name: String) {
        val user = gateway.fetch<User>("users/rename", gateway.encode(JsonPrimitive(name)))
        current.update { (it as? Session.SignedIn)?.copy(user = user) ?: it }
    }

    suspend fun connect(address: String) {
        val server = normalizeServerUrl(address)
        val health = read<ServerHealth>(server, "health")
        val config = read<ServerConfig>(server, "config")
        if (health?.ok != true || config?.googleClientId == null) throw KiiroException("這個網址不是 KIIRO 伺服器")
        settings.setServer(server)
    }

    private suspend inline fun <reified T> read(server: String, path: String): T? = try {
        json.decodeFromString<T>(api.get(server, path))
    } catch (error: ApiException) {
        if (error.status == 0) throw KiiroException("連不到伺服器,請檢查網址與網路")
        null
    } catch (_: SerializationException) {
        null
    }

    suspend fun signOut() {
        credentials.clear()
        gateway.clear()
        settings.resetPreferences()
        google.forget()
        current.value = Session.SignedOut
    }

    private suspend fun open(server: String, issued: IssuedSession) {
        gateway.clear()
        save(server, issued)
        gateway.refresh()
        current.value = Session.SignedIn(checkNotNull(issued.user), server)
    }

    private suspend fun renew(stored: Credentials) {
        if (Clock.System.now().toEpochMilliseconds() - stored.issuedAt < renewAfter.inWholeMilliseconds) return
        try {
            save(stored.server, gateway.fetch<IssuedSession>("session/renew"))
        } catch (_: ApiException) {
            return
        }
    }

    private suspend fun save(server: String, issued: IssuedSession) = credentials.save(
        Credentials(server, checkNotNull(issued.signingKey), issued.token, Clock.System.now().toEpochMilliseconds()),
    )
}
