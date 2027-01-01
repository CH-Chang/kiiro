package app.kiiro.screens.login

import android.app.Activity
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import app.kiiro.data.KiiroException
import app.kiiro.data.drive.DriveAccess
import app.kiiro.data.security.PasskeyClient
import app.kiiro.data.session.GoogleSignIn
import app.kiiro.data.session.SecondFactor
import app.kiiro.data.session.SessionRepository
import app.kiiro.data.settings.ConnectionMode
import app.kiiro.data.settings.SettingsStore
import app.kiiro.screens.common.ActionViewModel
import dagger.hilt.android.lifecycle.HiltViewModel
import javax.inject.Inject

@HiltViewModel
class LoginViewModel @Inject constructor(
    private val sessions: SessionRepository,
    private val google: GoogleSignIn,
    private val driveAccess: DriveAccess,
    private val passkeys: PasskeyClient,
    private val settings: SettingsStore,
) : ActionViewModel() {
    val signingIn = action()
    val verifying = action()
    val usingPasskey = action()
    val connecting = action()
    var secondFactor by mutableStateOf<SecondFactor?>(null)
        private set

    fun signIn(server: String, activity: Activity) = signingIn.run<Unit> {
        google.request(activity, sessions.clientId(server))?.let { secondFactor = sessions.signIn(server, it) }
    }

    fun openDrive(activity: Activity) = signingIn.run<Unit> {
        driveAccess.authorize(activity::askConsent)
        sessions.openDrive()
    }

    fun verify(server: String, code: String) {
        val factor = secondFactor ?: return
        usingPasskey.reset()
        verifying.run<Unit>({ secondFactor = null }) { sessions.verify(server, factor, code.trim()) }
    }

    fun usePasskey(server: String, activity: Activity) {
        val factor = secondFactor ?: return
        verifying.reset()
        usingPasskey.run<Unit>({ secondFactor = null }) {
            val response = try {
                passkeys.answer(activity, factor.passkey.toString())
            } catch (_: KiiroException) {
                throw KiiroException("沒有完成 Passkey 驗證,請重試或改用驗證碼")
            }
            sessions.verifyPasskey(server, factor, response)
        }
    }

    fun cancelSecondFactor() {
        secondFactor = null
        verifying.reset()
        usingPasskey.reset()
    }

    fun connect(address: String) = connecting.run<Unit> { sessions.connect(address) }

    fun useDrive() = connecting.run<Unit> { settings.setMode(ConnectionMode.Drive) }

    fun changeConnection() = connecting.run<Unit> { sessions.changeConnection() }
}
