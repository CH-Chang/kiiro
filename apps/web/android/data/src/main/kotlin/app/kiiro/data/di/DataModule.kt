package app.kiiro.data.di

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.core.DataStoreFactory
import androidx.datastore.core.handlers.ReplaceFileCorruptionHandler
import androidx.datastore.dataStoreFile
import androidx.room.Room
import app.kiiro.data.cache.CacheDatabase
import app.kiiro.data.session.CredentialStore
import app.kiiro.data.session.SecureCredentialStore
import app.kiiro.data.settings.Settings
import app.kiiro.data.settings.SettingsSerializer
import dagger.Binds
import dagger.Module
import dagger.Provides
import dagger.hilt.InstallIn
import dagger.hilt.android.qualifiers.ApplicationContext
import dagger.hilt.components.SingletonComponent
import io.ktor.client.HttpClient
import io.ktor.client.engine.okhttp.OkHttp
import io.ktor.client.plugins.HttpTimeout
import javax.inject.Singleton
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.serialization.json.Json

private const val CONNECT_TIMEOUT = 10_000L
private const val REQUEST_TIMEOUT = 30_000L

@Module
@InstallIn(SingletonComponent::class)
internal interface DataModule {
    @Binds
    fun credentials(store: SecureCredentialStore): CredentialStore

    companion object {
        @Provides
        @Singleton
        fun json() = Json { ignoreUnknownKeys = true }

        @Provides
        @Singleton
        fun http() = HttpClient(OkHttp) {
            install(HttpTimeout) {
                connectTimeoutMillis = CONNECT_TIMEOUT
                requestTimeoutMillis = REQUEST_TIMEOUT
            }
        }

        @Provides
        @Singleton
        fun scope() = CoroutineScope(SupervisorJob() + Dispatchers.Default)

        @Provides
        @Singleton
        fun database(@ApplicationContext context: Context) =
            Room.databaseBuilder(context, CacheDatabase::class.java, "responses").fallbackToDestructiveMigration(true).build()

        @Provides
        fun responses(database: CacheDatabase) = database.responses()

        @Provides
        @Singleton
        fun settings(@ApplicationContext context: Context, json: Json): DataStore<Settings> = DataStoreFactory.create(
            serializer = SettingsSerializer(json),
            corruptionHandler = ReplaceFileCorruptionHandler { Settings() },
            produceFile = { context.dataStoreFile("settings.json") },
        )
    }
}
