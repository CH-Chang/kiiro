package app.kiiro.data.settings

import androidx.datastore.core.DataStore
import app.kiiro.data.BuildConfig
import javax.inject.Inject
import javax.inject.Singleton
import kotlinx.serialization.Serializable

@Serializable
enum class ThemeChoice { System, Light, Dark }

@Serializable
data class Preferences(
    val ledgerId: String? = null,
    val paymentToolId: String = "line-pay",
    val cardId: String? = null,
    val usesBalance: Boolean = false,
    val registrationsCollapsed: Boolean = false,
    val activeRulesOnly: Boolean = false,
    val dismissedSuggestions: List<String> = emptyList(),
)

@Serializable
data class Settings(
    val theme: ThemeChoice = ThemeChoice.Light,
    val idleMotion: Boolean = true,
    val serverUrl: String = BuildConfig.SERVER_URL,
    val preferences: Preferences = Preferences(),
)

@Singleton
class SettingsStore @Inject constructor(private val store: DataStore<Settings>) {
    val settings = store.data

    suspend fun setTheme(theme: ThemeChoice) = update { it.copy(theme = theme) }

    suspend fun setIdleMotion(enabled: Boolean) = update { it.copy(idleMotion = enabled) }

    suspend fun setServer(url: String) = update { it.copy(serverUrl = url) }

    suspend fun updatePreferences(change: (Preferences) -> Preferences) =
        update { it.copy(preferences = change(it.preferences)) }

    suspend fun resetPreferences() = updatePreferences { Preferences() }

    private suspend fun update(change: (Settings) -> Settings) {
        store.updateData(change)
    }
}
