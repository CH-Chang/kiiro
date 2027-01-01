package app.kiiro.data.security

import android.app.Activity
import android.content.Context
import androidx.credentials.CreatePublicKeyCredentialRequest
import androidx.credentials.CreatePublicKeyCredentialResponse
import androidx.credentials.CredentialManager
import androidx.credentials.GetCredentialRequest
import androidx.credentials.GetPublicKeyCredentialOption
import androidx.credentials.PublicKeyCredential
import androidx.credentials.exceptions.CreateCredentialException
import androidx.credentials.exceptions.GetCredentialException
import app.kiiro.data.KiiroException
import dagger.hilt.android.qualifiers.ApplicationContext
import javax.inject.Inject

private const val FAILED = "Passkey 未完成"

class PasskeyClient @Inject constructor(@ApplicationContext context: Context) {
    private val credentials = CredentialManager.create(context)

    suspend fun create(activity: Activity, options: String): String {
        val response = try {
            credentials.createCredential(activity, CreatePublicKeyCredentialRequest(options))
        } catch (_: CreateCredentialException) {
            null
        } catch (_: IllegalArgumentException) {
            null
        }
        return (response as? CreatePublicKeyCredentialResponse)?.registrationResponseJson ?: throw KiiroException(FAILED)
    }

    suspend fun answer(activity: Activity, options: String): String {
        val credential = try {
            val request = GetCredentialRequest.Builder().addCredentialOption(GetPublicKeyCredentialOption(options)).build()
            credentials.getCredential(activity, request).credential
        } catch (_: GetCredentialException) {
            null
        } catch (_: IllegalArgumentException) {
            null
        }
        return (credential as? PublicKeyCredential)?.authenticationResponseJson ?: throw KiiroException(FAILED)
    }
}
