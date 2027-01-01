package app.kiiro.data.repository

import android.content.Context
import dagger.hilt.android.qualifiers.ApplicationContext
import javax.inject.Inject
import javax.inject.Singleton
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.flowOn
import kotlinx.coroutines.flow.stateIn
import kotlinx.serialization.Serializable
import kotlinx.serialization.Transient
import kotlinx.serialization.json.Json

@Serializable
data class CardFaceShape(val ratio: Float, val crop: List<Float>? = null)

@Serializable
data class CatalogCard(
    val id: String,
    val bankCode: String,
    val name: String,
    val imageUrl: String?,
    val face: CardFaceShape? = null,
    val discontinued: Boolean = false,
)

@Serializable
data class Bank(val code: String, val name: String)

@Serializable
data class Catalog(val banks: List<Bank> = emptyList(), val cards: List<CatalogCard> = emptyList()) {
    @Transient
    private val byId = cards.associateBy { it.id }

    @Transient
    private val bankNames = banks.associate { it.code to it.name }

    fun card(id: String?) = byId[id]
    fun bankName(code: String) = bankNames[code].orEmpty()
}

@Singleton
class CatalogRepository @Inject constructor(@ApplicationContext context: Context, json: Json, scope: CoroutineScope) {
    val catalog = flow {
        val text = context.assets.open("public/catalog/catalog.json").bufferedReader().use { it.readText() }
        emit(json.decodeFromString<Catalog>(text))
    }.flowOn(Dispatchers.IO).stateIn(scope, SharingStarted.Lazily, Catalog())
}
