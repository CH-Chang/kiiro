package app.kiiro.screens.registration

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import androidx.lifecycle.ViewModel
import androidx.lifecycle.compose.LifecycleResumeEffect
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import app.kiiro.data.model.Card
import app.kiiro.data.reminders.ReminderScheduler
import app.kiiro.data.repository.LedgerBook
import app.kiiro.domain.todayInTaipei
import dagger.hilt.android.lifecycle.HiltViewModel
import javax.inject.Inject
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

@HiltViewModel
class RemindersViewModel @Inject constructor(ledgerBook: LedgerBook, private val scheduler: ReminderScheduler) : ViewModel() {
    val cards = ledgerBook.book.map { it.data?.ownedCards }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), null)

    fun schedule(cards: List<Card>) {
        viewModelScope.launch { scheduler.replace(upcomingReminders(cards, todayInTaipei())) }
    }
}

@Composable
fun RegistrationReminders(model: RemindersViewModel = hiltViewModel()) {
    val cards by model.cards.collectAsStateWithLifecycle()
    LifecycleResumeEffect(cards) {
        cards?.let(model::schedule)
        onPauseOrDispose {}
    }
}
