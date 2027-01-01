package app.kiiro.data.security

import android.app.Activity
import app.kiiro.data.KiiroException
import app.kiiro.data.api.ApiClient
import app.kiiro.data.api.ApiException
import app.kiiro.data.session.CredentialStore
import java.net.URI
import javax.inject.Inject
import kotlinx.serialization.Serializable
import kotlinx.serialization.SerializationException
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonObjectBuilder
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put

private const val NOTHING = "null"
private const val UNREADABLE = "伺服器回傳的資料無法讀取,請更新 App"

@Serializable
data class SavedPasskey(val id: String, val name: String, val rpId: String, val createdAt: Long)

@Serializable
data class SecurityStatus(
    val enabled: Boolean,
    val recoveryCodes: Int,
    val passkeys: List<SavedPasskey>,
    val canAddPasskey: Boolean,
)

@Serializable
data class TotpSetup(val secret: String, val uri: String, val setup: String)

@Serializable
private data class SecurityConfig(val accountSecurity: Boolean = false)

@Serializable
private data class RecoveryCodes(val recoveryCodes: List<String>)

@Serializable
private data class PasskeySetup(val options: JsonObject, val setup: String)

@Serializable
private data class PasskeyChallenge(val token: String, val passkey: JsonObject? = null)

class AccountSecurityRepository @Inject constructor(
    private val api: ApiClient,
    private val credentials: CredentialStore,
    private val passkeys: PasskeyClient,
    private val json: Json,
) {
    suspend fun isAvailable(): Boolean {
        val server = credentials.read()?.server ?: return false
        return try {
            decode<SecurityConfig?>(api.get(server, "config"))?.accountSecurity == true
        } catch (_: ApiException) {
            false
        }
    }

    suspend fun host(): String? = credentials.read()?.let { URI(it.server).host }

    suspend fun status(): SecurityStatus = decode(call("status"))

    suspend fun beginTotp(): TotpSetup = decode(call("totp/begin"))

    suspend fun enableTotp(setup: String, code: String): List<String> {
        val response = call("totp/enable") {
            put("setup", setup)
            put("code", code)
        }
        return decode<RecoveryCodes>(response).recoveryCodes
    }

    suspend fun disableTotp(code: String) {
        call("totp/disable") { put("code", code) }
    }

    suspend fun disableTotpWithPasskey(activity: Activity) {
        val challenge = decode<PasskeyChallenge?>(call("challenge"))
        val options = challenge?.passkey ?: throw KiiroException("這個網址沒有可用的 Passkey")
        val response = explaining("沒有完成 Passkey 驗證,請重試") { passkeys.answer(activity, options.toString()) }
        call("totp/disable") {
            put("token", challenge.token)
            put("passkey", json.parseToJsonElement(response))
        }
    }

    suspend fun renewRecoveryCodes(code: String): List<String> =
        decode<RecoveryCodes>(call("recovery-codes") { put("code", code) }).recoveryCodes

    suspend fun addPasskey(activity: Activity, name: String, code: String) {
        val setup = decode<PasskeySetup>(call("passkeys/begin") { put("code", code) })
        val response = explaining("沒有完成 Passkey 設定,請等下一組驗證碼後重試") { passkeys.create(activity, setup.options.toString()) }
        call("passkeys/finish") {
            put("setup", setup.setup)
            put("name", name)
            put("response", json.parseToJsonElement(response))
        }
    }

    suspend fun removePasskey(id: String) {
        call("passkeys/remove") { put("id", id) }
    }

    suspend fun signOutEverywhere() {
        call("sign-out-everywhere")
    }

    private suspend fun call(path: String) = api.call("security/$path", NOTHING)

    private suspend fun call(path: String, input: JsonObjectBuilder.() -> Unit) =
        api.call("security/$path", buildJsonObject(input).toString())

    private inline fun <reified T> decode(body: String): T = try {
        json.decodeFromString<T>(body)
    } catch (_: SerializationException) {
        throw ApiException(0, UNREADABLE)
    }

    private suspend fun explaining(message: String, action: suspend () -> String): String = try {
        action()
    } catch (_: KiiroException) {
        throw KiiroException(message)
    }
}
