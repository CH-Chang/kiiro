package app.kiiro.screens.payments

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.viewModelScope
import app.kiiro.data.payments.InstalledApp
import app.kiiro.data.payments.PaymentAccess
import app.kiiro.data.payments.PaymentNotifications
import app.kiiro.data.payments.PaymentRule
import app.kiiro.data.repository.CardSecretRepository
import app.kiiro.data.repository.LedgerBook
import app.kiiro.screens.common.ActionViewModel
import dagger.hilt.android.lifecycle.HiltViewModel
import javax.inject.Inject
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.filterNotNull
import kotlinx.coroutines.flow.flatMapLatest
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn

@OptIn(ExperimentalCoroutinesApi::class)
@HiltViewModel
class PaymentNotificationsViewModel @Inject constructor(
    private val notifications: PaymentNotifications,
    ledgerBook: LedgerBook,
    secrets: CardSecretRepository,
) : ActionViewModel() {
    val book = ledgerBook.book.map { it.data }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), null)
    val lastFours = ledgerBook.book.map { it.data?.ownedCards }.filterNotNull().distinctUntilChanged()
        .flatMapLatest(secrets::observe)
        .map { saved -> saved.mapValues { it.value.lastFour } }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyMap())

    var access by mutableStateOf<PaymentAccess?>(null)
        private set
    var rules by mutableStateOf<List<PaymentRule>>(emptyList())
        private set

    val loading = action()
    val saving = action()

    fun refresh() = loading.run<Unit> {
        access = notifications.access()
        rules = notifications.rules()
    }

    fun save(rule: PaymentRule, onSaved: () -> Unit = {}) {
        val isNew = rules.none { it.id == rule.id }
        store(if (isNew) rules + rule else rules.map { if (it.id == rule.id) rule else it }, onSaved)
    }

    fun delete(rule: PaymentRule, onDeleted: () -> Unit) = store(rules.filter { it.id != rule.id }, onDeleted)

    fun samples(packageName: String) = notifications.samples().filter { it.packageName == packageName }

    suspend fun apps(): List<InstalledApp> = notifications.apps()

    private fun store(next: List<PaymentRule>, onSaved: () -> Unit) = saving.run<Unit>({ onSaved() }) {
        notifications.save(next)
        rules = next
    }
}
