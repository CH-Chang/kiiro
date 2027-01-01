package app.kiiro.screens.login

import android.app.Activity
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import app.kiiro.data.session.GoogleSignIn
import app.kiiro.data.session.SecondFactor
import app.kiiro.data.session.SessionRepository
import app.kiiro.data.settings.SettingsStore
import app.kiiro.screens.common.ActionViewModel
import dagger.hilt.android.lifecycle.HiltViewModel
import javax.inject.Inject

@HiltViewModel
class LoginViewModel @Inject constructor(
    private val sessions: SessionRepository,
    private val google: GoogleSignIn,
    private val settings: SettingsStore,
) : ActionViewModel() {
    val signingIn = action()
    val verifying = action()
    val connecting = action()
    var secondFactor by mutableStateOf<SecondFactor?>(null)
        private set

    fun signIn(server: String, activity: Activity) = signingIn.run<Unit> {
        google.request(activity, sessions.clientId(server))?.let { secondFactor = sessions.signIn(server, it) }
    }

    fun verify(server: String, code: String) = verifying.run<Unit>({ secondFactor = null }) { sessions.verify(server, checkNotNull(secondFactor), code.trim()) }

    fun cancelSecondFactor() {
        secondFactor = null
        verifying.reset()
    }

    fun connect(address: String) = connecting.run<Unit> { sessions.connect(address) }

    fun changeServer() = connecting.run<Unit> { settings.setServer("") }
}
