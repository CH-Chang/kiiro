package app.kiiro.screens.settings

import androidx.lifecycle.viewModelScope
import app.kiiro.data.repository.CardSecretRepository
import app.kiiro.data.repository.ChannelRepository
import app.kiiro.data.repository.LedgerBook
import app.kiiro.data.session.Session
import app.kiiro.data.session.SessionRepository
import app.kiiro.data.settings.SettingsStore
import app.kiiro.data.settings.ThemeChoice
import app.kiiro.screens.common.ActionViewModel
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
    val server get() = (sessions.session.value as? Session.SignedIn)?.server.orEmpty()

    fun setTheme(theme: ThemeChoice) {
        viewModelScope.launch { store.setTheme(theme) }
    }

    fun setIdleMotion(enabled: Boolean) {
        viewModelScope.launch { store.setIdleMotion(enabled) }
    }

    suspend fun rename(name: String) = sessions.rename(name)

    suspend fun signOut() = sessions.signOut()

    suspend fun changeServer() {
        sessions.signOut()
        store.setServer("")
    }

    suspend fun addTool(name: String) {
        channels.addPaymentTool(name)
    }

    suspend fun deleteTool(id: String) = channels.deletePaymentTool(id)

    suspend fun clearSecrets() = secrets.clear()
}
