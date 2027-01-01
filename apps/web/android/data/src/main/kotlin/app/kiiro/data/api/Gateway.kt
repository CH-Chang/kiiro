package app.kiiro.data.api

import app.kiiro.data.cache.CachedResponse
import app.kiiro.data.cache.ResponseDao
import app.kiiro.data.drive.DriveEngine
import app.kiiro.data.session.DataSource
import java.util.concurrent.atomic.AtomicInteger
import javax.inject.Inject
import javax.inject.Singleton
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.transformLatest
import kotlinx.coroutines.flow.update
import kotlinx.serialization.DeserializationStrategy
import kotlinx.serialization.SerializationException
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.encodeToJsonElement
import kotlinx.serialization.serializer

internal const val UNREADABLE = "伺服器回傳的資料無法讀取,請更新 App"

private const val OWNER = "owner"

data class Loadable<out T>(val data: T? = null, val error: ApiException? = null)

@Singleton
class Gateway @Inject constructor(
    private val api: ApiClient,
    private val drive: DriveEngine,
    private val cache: ResponseDao,
    @PublishedApi internal val json: Json,
) {
    private val revision = MutableStateFlow(0)
    private val account = AtomicInteger()

    @Volatile
    private var source = DataSource.Server

    fun refresh() = revision.update { it + 1 }

    suspend fun clear() {
        account.incrementAndGet()
        cache.clear()
    }

    internal fun use(source: DataSource) {
        this.source = source
    }

    internal suspend fun claim(userId: String) {
        val owner = "$source:$userId"
        if (cache.observe(OWNER).first() == owner) return
        clear()
        cache.save(CachedResponse(OWNER, owner))
    }

    fun encode(vararg arguments: JsonElement) = JsonArray(arguments.toList()).toString()

    inline fun <reified T> element(value: T): JsonElement = json.encodeToJsonElement(value)

    inline fun <reified T : Any> query(path: String, arguments: String = "[]"): Flow<Loadable<T>> =
        query(path, arguments, serializer<T>())

    suspend inline fun <reified T> fetch(path: String, arguments: String = "[]"): T =
        decode(serializer<T>(), call(path, arguments))

    suspend inline fun <reified T> change(path: String, arguments: String): T =
        fetch<T>(path, arguments).also { refresh() }

    suspend fun run(path: String, arguments: String) {
        call(path, arguments)
        refresh()
    }

    suspend fun call(path: String, arguments: String): String = when (source) {
        DataSource.Server -> api.call(path, arguments)
        DataSource.Drive -> api.track { drive.call(path, arguments) }
    }

    inline fun <reified T> decode(body: String): T = decode(serializer<T>(), body)

    fun <T> decode(deserializer: DeserializationStrategy<T>, body: String): T = try {
        json.decodeFromString(deserializer, body)
    } catch (_: SerializationException) {
        throw ApiException(0, UNREADABLE)
    }

    private fun <T> decodeSaved(deserializer: DeserializationStrategy<T>, body: String): T? = try {
        decode(deserializer, body)
    } catch (_: ApiException) {
        null
    }

    @OptIn(ExperimentalCoroutinesApi::class)
    fun <T : Any> query(path: String, arguments: String, deserializer: DeserializationStrategy<T>): Flow<Loadable<T>> {
        val request = path + arguments
        val saved = cache.observe(request).distinctUntilChanged().map { body ->
            body?.let { decodeSaved(deserializer, it) }
        }
        val failure = revision.transformLatest {
            emit(null)
            val started = account.get()
            try {
                val body = call(path, arguments)
                decode(deserializer, body)
                if (started == account.get()) cache.save(CachedResponse(request, body))
            } catch (error: ApiException) {
                emit(error)
            }
        }
        return combine(saved, failure, ::Loadable)
    }
}
