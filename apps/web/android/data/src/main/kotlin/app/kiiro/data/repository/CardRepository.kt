package app.kiiro.data.repository

import app.kiiro.data.api.Gateway
import app.kiiro.data.model.Card
import app.kiiro.data.model.CardInput
import javax.inject.Inject
import kotlinx.serialization.json.JsonPrimitive

class CardRepository @Inject constructor(private val gateway: Gateway) {
    suspend fun create(input: CardInput): Card = gateway.change("cards/create", gateway.encode(gateway.element(input)))

    suspend fun update(id: String, input: CardInput): Card =
        gateway.change("cards/update", gateway.encode(JsonPrimitive(id), gateway.element(input)))

    suspend fun delete(id: String) = gateway.run("cards/delete", gateway.encode(JsonPrimitive(id)))
}
