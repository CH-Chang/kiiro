package app.kiiro.data.repository

import app.kiiro.data.api.Gateway
import app.kiiro.data.api.Loadable
import app.kiiro.data.model.Invitation
import app.kiiro.data.model.Ledger
import app.kiiro.data.model.LedgerInput
import app.kiiro.data.model.LedgerRole
import app.kiiro.data.model.Member
import javax.inject.Inject
import kotlinx.coroutines.flow.Flow
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put

class LedgerRepository @Inject constructor(private val gateway: Gateway) {
    fun members(ledgerId: String): Flow<Loadable<List<Member>>> = gateway.query("ledgers/members", encode(ledgerId))

    fun invitations(): Flow<Loadable<List<Invitation>>> = gateway.query("ledgers/invitations")

    suspend fun answer(ledgerId: String, accepted: Boolean) =
        gateway.run("ledgers/answerInvitation", gateway.encode(JsonPrimitive(ledgerId), JsonPrimitive(accepted)))

    suspend fun create(input: LedgerInput): Ledger = gateway.change("ledgers/create", gateway.encode(gateway.element(input)))

    suspend fun update(id: String, input: LedgerInput): Ledger =
        gateway.change("ledgers/update", gateway.encode(JsonPrimitive(id), gateway.element(input)))

    suspend fun delete(id: String) = gateway.run("ledgers/delete", encode(id))

    suspend fun join(code: String): Ledger = gateway.change("ledgers/join", encode(code))

    suspend fun rotateInvite(id: String) = gateway.run("ledgers/rotateInvite", encode(id))

    suspend fun close(id: String, date: String) = gateway.run("ledgers/close", encode(id, date))

    suspend fun reopen(id: String, date: String) = gateway.run("ledgers/reopen", encode(id, date))

    suspend fun addMember(id: String, email: String, role: LedgerRole) {
        val member = buildJsonObject {
            put("email", email)
            put("role", role.name.lowercase())
        }
        gateway.run("ledgers/addMember", gateway.encode(JsonPrimitive(id), member))
    }

    suspend fun changeRole(id: String, memberId: String, role: LedgerRole) =
        gateway.run("ledgers/changeRole", encode(id, memberId, role.name.lowercase()))

    suspend fun transferOwnership(id: String, memberId: String) = gateway.run("ledgers/transferOwnership", encode(id, memberId))

    suspend fun removeMember(id: String, memberId: String) = gateway.run("ledgers/removeMember", encode(id, memberId))

    private fun encode(vararg values: String) = gateway.encode(*values.map { JsonPrimitive(it) }.toTypedArray())
}
