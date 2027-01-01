package app.kiiro.data.repository

import app.kiiro.data.model.Card
import app.kiiro.data.model.CardSecrets
import app.kiiro.data.session.SecureStore
import javax.inject.Inject
import javax.inject.Singleton
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.flowOn
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.Json

private const val PREFIX = "card:"

@Singleton
class CardSecretRepository @Inject constructor(private val store: SecureStore, private val json: Json) {
    private val revision = MutableStateFlow(0)

    fun observe(cards: List<Card>): Flow<Map<String, CardSecrets>> = revision.map {
        cards.mapNotNull { card -> store.read(PREFIX + card.id)?.let { card.id to json.decodeFromString<CardSecrets>(it) } }.toMap()
    }.flowOn(Dispatchers.IO)

    suspend fun save(cardId: String, secrets: CardSecrets) = change { store.write(PREFIX + cardId, json.encodeToString(secrets)) }

    suspend fun clear() = change { store.clear(PREFIX) }

    private suspend fun change(action: () -> Unit) {
        withContext(Dispatchers.IO) { action() }
        revision.update { it + 1 }
    }
}
