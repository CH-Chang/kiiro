package app.kiiro.screens.security

import android.app.KeyguardManager
import androidx.biometric.BiometricManager.Authenticators.BIOMETRIC_WEAK
import androidx.biometric.BiometricManager.Authenticators.DEVICE_CREDENTIAL
import androidx.biometric.BiometricPrompt
import androidx.core.content.ContextCompat
import androidx.fragment.app.FragmentActivity
import app.kiiro.data.KiiroException
import kotlin.coroutines.resume
import kotlin.coroutines.resumeWithException
import kotlinx.coroutines.suspendCancellableCoroutine

class ScreenLockMissingException : KiiroException("請先在手機設定指紋、臉部辨識或螢幕鎖定")

private val lockouts = setOf(BiometricPrompt.ERROR_LOCKOUT, BiometricPrompt.ERROR_LOCKOUT_PERMANENT)

private fun explain(code: Int) = when (code) {
    BiometricPrompt.ERROR_NO_DEVICE_CREDENTIAL -> ScreenLockMissingException()
    in lockouts -> KiiroException("嘗試次數過多,請稍後再試")
    else -> KiiroException("尚未解鎖,請再試一次")
}

suspend fun authenticate(activity: FragmentActivity) {
    if (!activity.getSystemService(KeyguardManager::class.java).isDeviceSecure) throw ScreenLockMissingException()
    val request = BiometricPrompt.PromptInfo.Builder()
        .setTitle("解鎖 KIIRO")
        .setAllowedAuthenticators(BIOMETRIC_WEAK or DEVICE_CREDENTIAL)
        .setConfirmationRequired(false)
        .build()
    suspendCancellableCoroutine { continuation ->
        val callback = object : BiometricPrompt.AuthenticationCallback() {
            override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) {
                if (continuation.isActive) continuation.resume(Unit)
            }

            override fun onAuthenticationError(errorCode: Int, errString: CharSequence) {
                if (continuation.isActive) continuation.resumeWithException(explain(errorCode))
            }
        }
        BiometricPrompt(activity, ContextCompat.getMainExecutor(activity), callback).authenticate(request)
    }
}
