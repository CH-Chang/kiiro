package app.kiiro.screens.ledgers

import androidx.lifecycle.viewModelScope
import app.kiiro.data.api.Loadable
import app.kiiro.data.model.Entry
import app.kiiro.data.model.Ledger
import app.kiiro.data.model.LedgerInput
import app.kiiro.data.model.LedgerRole
import app.kiiro.data.model.Member
import app.kiiro.data.repository.LedgerBook
import app.kiiro.data.repository.LedgerRepository
import app.kiiro.data.repository.TransactionRepository
import app.kiiro.data.session.DataSource
import app.kiiro.data.session.Session
import app.kiiro.data.session.SessionRepository
import app.kiiro.domain.DateRange
import app.kiiro.screens.common.ActionViewModel
import dagger.hilt.android.lifecycle.HiltViewModel
import javax.inject.Inject
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

@HiltViewModel
class LedgersViewModel @Inject constructor(
    private val ledgerBook: LedgerBook,
    private val ledgers: LedgerRepository,
    private val transactions: TransactionRepository,
    private val sessions: SessionRepository,
) : ActionViewModel() {
    val book = ledgerBook.book.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), null)
    private val session get() = sessions.session.value as? Session.SignedIn
    val server get() = session?.server.orEmpty()
    val canShare get() = session?.source == DataSource.Server

    fun refresh() = ledgerBook.refresh()

    fun members(ledger: Ledger): Flow<Loadable<List<Member>>> = ledgers.members(ledger.id)

    fun entries(ledger: Ledger, range: DateRange?): Flow<Loadable<List<Entry>>> = transactions.entries(ledger.id, range)

    fun select(id: String) {
        viewModelScope.launch { ledgerBook.selectLedger(id) }
    }

    suspend fun save(ledger: Ledger?, input: LedgerInput) {
        if (ledger == null) ledgerBook.selectLedger(ledgers.create(input).id) else ledgers.update(ledger.id, input)
    }

    suspend fun join(code: String) = ledgerBook.selectLedger(ledgers.join(code.trim()).id)

    suspend fun delete(ledger: Ledger) = ledgers.delete(ledger.id)

    suspend fun rotateInvite(ledger: Ledger) = ledgers.rotateInvite(ledger.id)

    suspend fun close(ledger: Ledger, date: String) = ledgers.close(ledger.id, date)

    suspend fun reopen(ledger: Ledger, date: String) = ledgers.reopen(ledger.id, date)

    suspend fun addMember(ledger: Ledger, email: String, role: LedgerRole) = ledgers.addMember(ledger.id, email.trim(), role)

    suspend fun changeRole(ledger: Ledger, member: Member, role: LedgerRole) =
        if (role == LedgerRole.Owner) ledgers.transferOwnership(ledger.id, member.userId) else ledgers.changeRole(ledger.id, member.userId, role)

    suspend fun removeMember(ledger: Ledger, member: Member) = ledgers.removeMember(ledger.id, member.userId)

    suspend fun detach(ledger: Ledger, entry: Entry) = transactions.removeFromLedger(ledger.id, entry.id)
}
