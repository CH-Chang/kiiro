package app.kiiro.screens.navigation

import androidx.lifecycle.viewModelScope
import app.kiiro.data.api.ApiClient
import app.kiiro.data.model.Suggestion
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

private val Suggestion.key get() = "${todayInTaipei()}:${channelId ?: note}"

@HiltViewModel
class ShellViewModel @Inject constructor(
    private val ledgerBook: LedgerBook,
    private val ledgers: LedgerRepository,
    private val transactions: TransactionRepository,
    private val settings: SettingsStore,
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
    }

    val suggestion = combine(habits, settings.settings) { habits, settings ->
        habits.find { it.key !in settings.preferences.dismissedSuggestions }
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), null)

    val answering = action()

    fun answer(ledgerId: String, accepted: Boolean) = answering.run<Unit> { ledgers.answer(ledgerId, accepted) }

    fun selectLedger(id: String) {
        viewModelScope.launch { ledgerBook.selectLedger(id) }
    }

    fun dismiss(suggestion: Suggestion) {
        val today = todayInTaipei()
        viewModelScope.launch {
            settings.updatePreferences { saved ->
                saved.copy(dismissedSuggestions = saved.dismissedSuggestions.filter { it.startsWith(today) } + suggestion.key)
            }
        }
    }
}
