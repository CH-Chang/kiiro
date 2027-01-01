package app.kiiro.data.session

import javax.inject.Inject
import javax.inject.Singleton
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json

private const val KEY = "session-credentials"

@Serializable
data class Credentials(val server: String, val signingKey: String, val token: String? = null, val issuedAt: Long)

interface CredentialStore {
    suspend fun read(): Credentials?
    suspend fun save(credentials: Credentials)
    suspend fun clear()
}

@Singleton
class SecureCredentialStore @Inject constructor(private val store: SecureStore, private val json: Json) : CredentialStore {
    private val mutex = Mutex()
    private var cached: Credentials? = null

    override suspend fun read() = locked {
        cached ?: store.read(KEY)?.let { json.decodeFromString<Credentials>(it) }.also { cached = it }
    }

    override suspend fun save(credentials: Credentials) = locked {
        store.write(KEY, json.encodeToString(credentials))
        cached = credentials
    }

    override suspend fun clear() = locked {
        store.remove(KEY)
        cached = null
    }

    private suspend fun <T> locked(action: () -> T) = mutex.withLock { withContext(Dispatchers.IO) { action() } }
}
