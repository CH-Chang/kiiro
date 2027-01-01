package app.kiiro.data.repository

import app.kiiro.data.api.Gateway
import app.kiiro.data.api.Loadable
import app.kiiro.data.model.Entry
import app.kiiro.data.model.Period
import app.kiiro.data.model.Quote
import app.kiiro.data.model.SpendProgress
import app.kiiro.data.model.Suggestion
import app.kiiro.data.model.TransactionInput
import app.kiiro.domain.DateRange
import javax.inject.Inject
import kotlinx.coroutines.flow.Flow
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive

class TransactionRepository @Inject constructor(private val gateway: Gateway) {
    fun entries(ledgerId: String, range: DateRange?): Flow<Loadable<List<Entry>>> {
        val period = range?.let { gateway.element(Period(it.from, it.to)) } ?: JsonObject(emptyMap())
        return gateway.query("transactions/listLedger", gateway.encode(JsonPrimitive(ledgerId), period))
    }

    fun capUsage(cardId: String, date: String): Flow<Loadable<Map<String, Double>>> =
        gateway.query("transactions/capUsage", gateway.encode(JsonPrimitive(cardId), JsonPrimitive(date)))

    fun targetProgress(cardId: String, date: String): Flow<Loadable<Map<String, SpendProgress>>> =
        gateway.query("transactions/targetProgress", gateway.encode(JsonPrimitive(cardId), JsonPrimitive(date)))

    suspend fun suggestions(): List<Suggestion> = gateway.fetch("transactions/suggest")

    suspend fun get(id: String): TransactionInput = gateway.fetch("transactions/get", gateway.encode(JsonPrimitive(id)))

    suspend fun compare(input: TransactionInput, amount: Double): List<Quote> =
        gateway.fetch("transactions/compareCards", gateway.encode(gateway.element(input.purchase(amount))))

    suspend fun save(input: TransactionInput): Entry = gateway.change("transactions/save", gateway.encode(gateway.element(input)))

    suspend fun delete(id: String) = gateway.run("transactions/delete", gateway.encode(JsonPrimitive(id)))

    suspend fun recalculate(cardId: String, from: String) =
        gateway.run("transactions/recalculate", gateway.encode(JsonPrimitive(cardId), JsonPrimitive(from)))

    suspend fun removeFromLedger(ledgerId: String, id: String) =
        gateway.run("transactions/removeFromLedger", gateway.encode(JsonPrimitive(ledgerId), JsonPrimitive(id)))
}
