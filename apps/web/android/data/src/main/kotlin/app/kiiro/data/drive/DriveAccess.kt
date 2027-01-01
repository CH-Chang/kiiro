package app.kiiro.data.drive

import android.content.Context
import android.content.Intent
import android.content.IntentSender
import app.kiiro.data.KiiroException
import app.kiiro.data.api.ApiException
import com.google.android.gms.auth.api.identity.AuthorizationRequest
import com.google.android.gms.auth.api.identity.AuthorizationResult
import com.google.android.gms.auth.api.identity.ClearTokenRequest
import com.google.android.gms.auth.api.identity.Identity
import com.google.android.gms.common.api.ApiException as GoogleException
import com.google.android.gms.common.api.Scope
import com.google.android.gms.tasks.Task
import dagger.hilt.android.qualifiers.ApplicationContext
import javax.inject.Inject
import javax.inject.Singleton
import kotlin.coroutines.resume
import kotlin.coroutines.resumeWithException
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock

private const val DRIVE_FILE = "https://www.googleapis.com/auth/drive.file"
private const val UNAVAILABLE = "無法連接 Google Drive,請稍後再試"
private const val DECLINED = "需要授權 Google Drive 才能繼續"
private const val EXPIRED = "需要重新連接 Google Drive"

@Singleton
class DriveAccess @Inject constructor(@ApplicationContext context: Context) {
    private val client = Identity.getAuthorizationClient(context)
    private val mutex = Mutex()
    private val expired = MutableStateFlow(false)

    private val failures = MutableSharedFlow<Unit>(extraBufferCapacity = 1)

    val needsReconnect = expired.asStateFlow()
    val rejections = failures.asSharedFlow()

    suspend fun authorize(askConsent: suspend (IntentSender) -> Intent?) {
        val result = request()
        val consent = result.pendingIntent
        val granted = if (result.hasResolution() && consent != null) readConsent(askConsent(consent.intentSender)) else result
        if (granted.accessToken == null) throw KiiroException(DECLINED)
        expired.value = false
    }

    internal suspend fun token(rejected: String?): String = mutex.withLock {
        if (rejected != null) forget(rejected)
        val result = request()
        val token = result.accessToken
        if (result.hasResolution() || token == null) {
            expired.value = true
            failures.tryEmit(Unit)
            throw ApiException(401, EXPIRED)
        }
        token
    }

    fun clearReconnect() {
        expired.value = false
    }

    private suspend fun request(): AuthorizationResult =
        client.authorize(AuthorizationRequest.builder().setRequestedScopes(listOf(Scope(DRIVE_FILE))).build()).await()

    private suspend fun forget(token: String) {
        try {
            client.clearToken(ClearTokenRequest.builder().setToken(token).build()).await()
        } catch (_: ApiException) {
            return
        }
    }

    private fun readConsent(answer: Intent?): AuthorizationResult = try {
        client.getAuthorizationResultFromIntent(answer)
    } catch (_: GoogleException) {
        throw KiiroException(DECLINED)
    }
}

private suspend fun <T> Task<T>.await(): T = suspendCancellableCoroutine { continuation ->
    addOnSuccessListener { continuation.resume(it) }
    addOnCanceledListener { continuation.cancel() }
    addOnFailureListener { continuation.resumeWithException(ApiException(0, UNAVAILABLE)) }
}
