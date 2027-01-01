package app.kiiro.screens.navigation

import androidx.lifecycle.viewModelScope
import app.kiiro.data.api.ApiClient
import app.kiiro.data.model.Suggestion
import app.kiiro.data.nearby.NearbyRepository
import app.kiiro.data.nearby.NearbySuggestion
import app.kiiro.data.repository.CatalogRepository
import app.kiiro.data.repository.LedgerBook
import app.kiiro.data.repository.LedgerRepository
import app.kiiro.data.repository.TransactionRepository
import app.kiiro.data.settings.SettingsStore
import app.kiiro.data.KiiroException
import app.kiiro.domain.todayInTaipei
import app.kiiro.screens.common.ActionViewModel
import dagger.hilt.android.lifecycle.HiltViewModel
import javax.inject.Inject
import kotlin.time.Duration.Companion.minutes
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

private val refreshInterval = 15.minutes

data class Prompt(
    val reason: String,
    val channelId: String?,
    val channelName: String,
    val note: String,
    val amount: Double?,
    val cardId: String?,
    val paymentToolId: String?,
    val fromGoogle: Boolean = false,
) {
    val name get() = if (channelId == null) note else channelName
    val key get() = "${todayInTaipei()}:${channelId ?: note}"
}

private fun NearbySuggestion.toPrompt() =
    Prompt("你在附近,要記一筆嗎?", channelId, channelName, note, amount, cardId, paymentToolId, fromGoogle)

private fun Suggestion.toPrompt() =
    Prompt("這個時間你常記,最近有 $days 天", channelId, channelName, note, amount, cardId, paymentToolId)

@HiltViewModel
class ShellViewModel @Inject constructor(
    private val ledgerBook: LedgerBook,
    private val ledgers: LedgerRepository,
    private val transactions: TransactionRepository,
    private val settings: SettingsStore,
    nearby: NearbyRepository,
    api: ApiClient,
    catalogs: CatalogRepository,
) : ActionViewModel() {
    val catalog = catalogs.catalog
    val book = ledgerBook.book.map { it.data }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), null)
    val loading = api.activity.map { it > 0 }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(), false)
    val invitations = ledgers.invitations().map { it.data.orEmpty() }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())

    private val habits = flow {
        while (true) {
            try {
                emit(transactions.suggestions())
            } catch (_: KiiroException) {
                emit(emptyList())
            }
            delay(refreshInterval)
        }
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())

    private val visited = nearby.suggestion.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), null)

    val suggestion = combine(visited, habits, settings.settings) { visited, habits, settings ->
        (listOfNotNull(visited?.toPrompt()) + habits.map { it.toPrompt() }).find { it.key !in settings.preferences.dismissedSuggestions }
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), null)

    val answering = action()

    fun answer(ledgerId: String, accepted: Boolean) = answering.run<Unit> { ledgers.answer(ledgerId, accepted) }

    fun selectLedger(id: String) {
        viewModelScope.launch { ledgerBook.selectLedger(id) }
    }

    fun dismiss(prompt: Prompt) {
        val today = todayInTaipei()
        viewModelScope.launch {
            settings.updatePreferences { saved ->
                saved.copy(dismissedSuggestions = saved.dismissedSuggestions.filter { it.startsWith(today) } + prompt.key)
            }
        }
    }
}
