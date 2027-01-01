package app.kiiro.screens.settings

import androidx.lifecycle.viewModelScope
import app.kiiro.data.repository.CardSecretRepository
import app.kiiro.data.repository.ChannelRepository
import app.kiiro.data.repository.LedgerBook
import app.kiiro.data.session.DataSource
import app.kiiro.data.session.Session
import app.kiiro.data.session.SessionRepository
import app.kiiro.data.settings.SettingsStore
import app.kiiro.data.settings.ThemeChoice
import app.kiiro.screens.common.ActionViewModel
import app.kiiro.screens.common.PUBLIC_SITE
import dagger.hilt.android.lifecycle.HiltViewModel
import javax.inject.Inject
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

@HiltViewModel
class SettingsViewModel @Inject constructor(
    private val sessions: SessionRepository,
    private val store: SettingsStore,
    private val channels: ChannelRepository,
    private val secrets: CardSecretRepository,
    ledgerBook: LedgerBook,
) : ActionViewModel() {
    val settings = store.settings.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), null)
    val tools = ledgerBook.book.map { book -> book.data?.tools.orEmpty().filter { it.userId.isNotEmpty() } }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())
    private val session get() = sessions.session.value as? Session.SignedIn
    val source get() = session?.source ?: DataSource.Server
    val server get() = session?.server.orEmpty()
    val site get() = server.ifEmpty { PUBLIC_SITE }

    fun setTheme(theme: ThemeChoice) {
        viewModelScope.launch { store.setTheme(theme) }
    }

    fun setIdleMotion(enabled: Boolean) {
        viewModelScope.launch { store.setIdleMotion(enabled) }
    }

    suspend fun rename(name: String) = sessions.rename(name)

    suspend fun signOut() = sessions.signOut()

    suspend fun changeConnection() = sessions.changeConnection()

    suspend fun addTool(name: String) {
        channels.addPaymentTool(name)
    }

    suspend fun deleteTool(id: String) = channels.deletePaymentTool(id)

    suspend fun clearSecrets() = secrets.clear()
}
