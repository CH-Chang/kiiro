package app.kiiro.data.session

import app.kiiro.data.KiiroException
import app.kiiro.data.api.ApiClient
import app.kiiro.data.api.ApiException
import app.kiiro.data.api.Gateway
import app.kiiro.data.api.UNREADABLE
import app.kiiro.data.drive.DriveAccess
import app.kiiro.data.drive.DriveEngine
import app.kiiro.data.model.User
import app.kiiro.data.reminders.ReminderScheduler
import app.kiiro.data.settings.ConnectionMode
import app.kiiro.data.settings.SettingsStore
import javax.inject.Inject
import javax.inject.Singleton
import kotlin.time.Clock
import kotlin.time.Duration.Companion.hours
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.serialization.Serializable
import kotlinx.serialization.SerializationException
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonPrimitive

private val renewAfter = 24.hours

enum class DataSource { Server, Drive }

sealed interface Session {
    data object Restoring : Session
    data object SignedOut : Session
    data class Failed(val error: ApiException) : Session
    data class SignedIn(val user: User, val server: String, val source: DataSource) : Session
}

@Serializable
private data class SignInRequest(
    val credential: String,
    val bearer: Boolean,
    val secondFactor: Boolean,
    val passkey: Boolean,
)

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
    private val drive: DriveEngine,
    private val driveAccess: DriveAccess,
    private val reminders: ReminderScheduler,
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
        val saved = settings.settings.first()
        current.value = try {
            when {
                saved.driveOpened -> enter(drive.open(), "", DataSource.Drive)
                saved.mode == ConnectionMode.Drive -> Session.SignedOut
                else -> restoreServer()
            }
        } catch (error: ApiException) {
            if (error.isSignedOut) Session.SignedOut else Session.Failed(error)
        }
    }

    private suspend fun restoreServer(): Session {
        val stored = credentials.read() ?: return Session.SignedOut
        gateway.use(DataSource.Server)
        val user = gateway.fetch<User>("users/profile")
        renew(stored)
        return enter(user, stored.server, DataSource.Server)
    }

    private suspend fun enter(user: User, server: String, source: DataSource): Session {
        gateway.use(source)
        gateway.claim(user.id)
        gateway.refresh()
        return Session.SignedIn(user, server, source)
    }

    suspend fun openDrive() {
        drive.close()
        val session = enter(drive.open(), "", DataSource.Drive)
        settings.setDriveOpened(true)
        current.value = session
    }

    suspend fun clientId(server: String): String {
        val config = gateway.decode<ServerConfig?>(api.get(server, "config"))
        return config?.googleClientId ?: throw ApiException(0, "伺服器尚未設定 Google 登入")
    }

    suspend fun signIn(server: String, credential: String): SecondFactor? {
        val request = SignInRequest(credential, bearer = true, secondFactor = true, passkey = true)
        val issued = gateway.decode<IssuedSession>(api.post(server, "session", json.encodeToString(request)))
        issued.secondFactor?.let { return it }
        open(server, issued)
        return null
    }

    suspend fun verify(server: String, secondFactor: SecondFactor, code: String) =
        answer(server, SecondFactorAnswer(secondFactor.token, code = code))

    suspend fun verifyPasskey(server: String, secondFactor: SecondFactor, response: String) =
        answer(server, SecondFactorAnswer(secondFactor.token, passkey = json.parseToJsonElement(response)))

    private suspend fun answer(server: String, answer: SecondFactorAnswer) =
        open(server, gateway.decode<IssuedSession>(api.post(server, "session/verify", json.encodeToString(answer))))

    suspend fun rename(name: String) {
        val user = gateway.fetch<User>("users/rename", gateway.encode(JsonPrimitive(name)))
        current.update { (it as? Session.SignedIn)?.copy(user = user) ?: it }
    }

    suspend fun connect(address: String) {
        val server = normalizeServerUrl(address)
        val health = read<ServerHealth>(server, "health")
        val config = read<ServerConfig>(server, "config")
        if (health?.ok != true || config?.googleClientId == null) throw KiiroException("這個網址不是 KIIRO 伺服器")
        settings.useServer(server)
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
        reminders.clear()
        credentials.clear()
        settings.setDriveOpened(false)
        drive.close()
        driveAccess.clearReconnect()
        gateway.clear()
        settings.resetPreferences()
        google.forget()
        current.value = Session.SignedOut
    }

    suspend fun changeConnection() {
        signOut()
        settings.disconnect()
    }

    private suspend fun open(server: String, issued: IssuedSession) {
        val user = issued.user ?: throw ApiException(0, UNREADABLE)
        save(server, issued)
        settings.setDriveOpened(false)
        current.value = enter(user, server, DataSource.Server)
    }

    private suspend fun renew(stored: Credentials) {
        if (Clock.System.now().toEpochMilliseconds() - stored.issuedAt < renewAfter.inWholeMilliseconds) return
        try {
            save(stored.server, gateway.decode<IssuedSession>(api.call("session/renew", "[]")))
        } catch (_: ApiException) {
            return
        }
    }

    private suspend fun save(server: String, issued: IssuedSession) {
        val signingKey = issued.signingKey ?: throw ApiException(0, UNREADABLE)
        credentials.save(Credentials(server, signingKey, issued.token, Clock.System.now().toEpochMilliseconds()))
    }
}
