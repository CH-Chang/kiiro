package app.kiiro.data.settings

import androidx.datastore.core.DataStore
import app.kiiro.data.BuildConfig
import javax.inject.Inject
import javax.inject.Singleton
import kotlinx.serialization.Serializable

@Serializable
enum class ThemeChoice { System, Light, Dark }

@Serializable
enum class ConnectionMode { Server, Drive }

@Serializable
data class Visit(val channelId: String, val latitude: Double, val longitude: Double, val at: Long)

@Serializable
data class Preferences(
    val ledgerId: String? = null,
    val paymentToolId: String = "line-pay",
    val cardId: String? = null,
    val usesBalance: Boolean = false,
    val registrationsCollapsed: Boolean = false,
    val activeRulesOnly: Boolean = false,
    val dismissedSuggestions: List<String> = emptyList(),
    val locationEnabled: Boolean = false,
    val visits: List<Visit> = emptyList(),
)

@Serializable
data class Settings(
    val theme: ThemeChoice = ThemeChoice.Light,
    val idleMotion: Boolean = true,
    val serverUrl: String = BuildConfig.SERVER_URL,
    val mode: ConnectionMode = ConnectionMode.Server,
    val disconnected: Boolean = false,
    val driveOpened: Boolean = false,
    val permissionsAsked: Boolean = false,
    val preferences: Preferences = Preferences(),
) {
    val needsConnection get() = mode == ConnectionMode.Server && (disconnected || serverUrl.isEmpty())
}

@Singleton
class SettingsStore @Inject constructor(private val store: DataStore<Settings>) {
    val settings = store.data

    suspend fun setTheme(theme: ThemeChoice) = update { it.copy(theme = theme) }

    suspend fun setIdleMotion(enabled: Boolean) = update { it.copy(idleMotion = enabled) }

    suspend fun useServer(url: String) = update { it.copy(serverUrl = url, mode = ConnectionMode.Server, disconnected = false) }

    suspend fun useDrive() = update { it.copy(mode = ConnectionMode.Drive, disconnected = false) }

    suspend fun disconnect() = update { it.copy(mode = ConnectionMode.Server, disconnected = true) }

    suspend fun setDriveOpened(opened: Boolean) = update { it.copy(driveOpened = opened) }

    suspend fun finishPermissions() = update { it.copy(permissionsAsked = true) }

    suspend fun updatePreferences(change: (Preferences) -> Preferences) =
        update { it.copy(preferences = change(it.preferences)) }

    suspend fun resetPreferences() = updatePreferences { Preferences() }

    private suspend fun update(change: (Settings) -> Settings) {
        store.updateData(change)
    }
}
