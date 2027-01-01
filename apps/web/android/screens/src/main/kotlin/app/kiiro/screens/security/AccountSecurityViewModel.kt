package app.kiiro.screens.security

import android.app.Activity
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.viewModelScope
import app.kiiro.data.api.ApiException
import app.kiiro.data.api.Loadable
import app.kiiro.data.security.AccountSecurityRepository
import app.kiiro.data.security.SecurityStatus
import app.kiiro.data.security.TotpSetup
import app.kiiro.data.session.SessionRepository
import app.kiiro.screens.common.ActionViewModel
import dagger.hilt.android.lifecycle.HiltViewModel
import javax.inject.Inject
import kotlinx.coroutines.launch

enum class CodeAction(val title: String, val submit: String, val description: String) {
    Disable("關閉兩步驟驗證", "關閉", "備用碼和 Passkey 會一併移除,之後只用 Google 帳號登入。"),
    Renew("更換備用碼", "更換", "舊的備用碼會立即失效。"),
    Passkey("新增 Passkey", "新增", "登入時可用這台裝置的指紋、臉部或安全金鑰代替驗證碼。"),
}

@HiltViewModel
class AccountSecurityViewModel @Inject constructor(
    private val security: AccountSecurityRepository,
    private val sessions: SessionRepository,
) : ActionViewModel() {
    val removing = action()

    var isAvailable by mutableStateOf(false)
        private set
    var status by mutableStateOf<Loadable<SecurityStatus>?>(null)
        private set
    var host by mutableStateOf<String?>(null)
        private set

    init {
        viewModelScope.launch {
            host = security.host()
            isAvailable = security.isAvailable()
            if (isAvailable) refresh()
        }
    }

    fun retry() {
        viewModelScope.launch { refresh() }
    }

    suspend fun beginTotp(): TotpSetup = security.beginTotp()

    suspend fun enableTotp(setup: TotpSetup, code: String): List<String> = security.enableTotp(setup.setup, code).also { refresh() }

    suspend fun confirm(action: CodeAction, name: String, code: String, activity: Activity): List<String>? {
        val codes = when (action) {
            CodeAction.Disable -> null.also { security.disableTotp(code) }
            CodeAction.Passkey -> null.also { security.addPasskey(activity, name.trim(), code) }
            CodeAction.Renew -> security.renewRecoveryCodes(code)
        }
        refresh()
        return codes
    }

    suspend fun disableWithPasskey(activity: Activity) {
        security.disableTotpWithPasskey(activity)
        refresh()
    }

    fun removePasskey(id: String) = removing.run<Unit> {
        security.removePasskey(id)
        refresh()
    }

    suspend fun signOutEverywhere() {
        security.signOutEverywhere()
        sessions.signOut()
    }

    private suspend fun refresh() {
        status = try {
            Loadable(security.status())
        } catch (error: ApiException) {
            Loadable(status?.data, error)
        }
    }
}
