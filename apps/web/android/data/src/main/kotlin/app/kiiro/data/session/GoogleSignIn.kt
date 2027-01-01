package app.kiiro.data.session

import app.kiiro.data.KiiroException
import android.app.Activity
import android.content.Context
import androidx.credentials.ClearCredentialStateRequest
import androidx.credentials.CredentialManager
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import androidx.credentials.exceptions.ClearCredentialException
import androidx.credentials.exceptions.GetCredentialCancellationException
import androidx.credentials.exceptions.GetCredentialException
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import dagger.hilt.android.qualifiers.ApplicationContext
import javax.inject.Inject

class SignInException : KiiroException("Google 登入未完成")

class GoogleSignIn @Inject constructor(@ApplicationContext context: Context) {
    private val credentials = CredentialManager.create(context)

    suspend fun request(activity: Activity, clientId: String): String? {
        val option = GetSignInWithGoogleOption.Builder(clientId).build()
        val request = GetCredentialRequest.Builder().addCredentialOption(option).build()
        val credential = try {
            credentials.getCredential(activity, request).credential
        } catch (_: GetCredentialCancellationException) {
            return null
        } catch (_: GetCredentialException) {
            throw SignInException()
        }
        if (credential !is CustomCredential || credential.type != GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL) {
            throw SignInException()
        }
        return GoogleIdTokenCredential.createFrom(credential.data).idToken
    }

    suspend fun forget() {
        try {
            credentials.clearCredentialState(ClearCredentialStateRequest())
        } catch (_: ClearCredentialException) {
            return
        }
    }
}
