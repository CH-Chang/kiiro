package app.kiiro.screens.nearby

import android.Manifest
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.unit.dp
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import app.kiiro.data.nearby.LocationReader
import app.kiiro.data.nearby.NearbyRepository
import app.kiiro.data.session.DataSource
import app.kiiro.data.session.Session
import app.kiiro.data.session.SessionRepository
import app.kiiro.data.settings.SettingsStore
import app.kiiro.design.Button
import app.kiiro.design.ErrorNote
import app.kiiro.design.Kiiro
import app.kiiro.design.Panel
import app.kiiro.design.SwitchField
import app.kiiro.design.Text
import app.kiiro.screens.common.ActionViewModel
import dagger.hilt.android.lifecycle.HiltViewModel
import javax.inject.Inject
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

private val permissions = arrayOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION)
private val attribution = Color(0xFF5E5E5E)

@HiltViewModel
class NearbyViewModel @Inject constructor(
    private val nearby: NearbyRepository,
    private val locations: LocationReader,
    private val sessions: SessionRepository,
    settings: SettingsStore,
) : ActionViewModel() {
    val preferences = settings.settings.map { it.preferences }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), null)
    val switching = action()
    val isAllowed get() = locations.isAllowed
    val isServer get() = (sessions.session.value as? Session.SignedIn)?.source == DataSource.Server

    fun setEnabled(enabled: Boolean) = switching.run<Unit> { nearby.setEnabled(enabled) }

    fun clearVisits() {
        viewModelScope.launch { nearby.clearVisits() }
    }
}

@Composable
fun NearbyPanel(model: NearbyViewModel = hiltViewModel()) {
    val saved by model.preferences.collectAsStateWithLifecycle()
    val preferences = saved ?: return
    val asking = rememberLauncherForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) { model.setEnabled(true) }
    Panel("位置推薦") {
        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
            SwitchField(
                "用位置推薦",
                preferences.locationEnabled,
                { enabled -> if (enabled && !model.isAllowed) asking.launch(permissions) else model.setEnabled(enabled) },
                hint = "在同一個地方記過兩次後,下次靠近就會問你要不要記。去過的位置只存在這台裝置,關閉或登出時會清除。",
                enabled = !model.switching.busy,
            )
            if (model.isServer) {
                Text(
                    "如果伺服器有開啟 Google 地圖,找不到去過的地方時,會把約略位置送到 Google 查詢附近商店。",
                    style = Kiiro.type.xs,
                    color = Kiiro.colors.muted,
                )
            }
            if (preferences.visits.isNotEmpty()) Button("清除 ${preferences.visits.size} 筆位置", model::clearVisits)
            ErrorNote(model.switching.error)
        }
    }
}

@Composable
fun GoogleMapsLabel(modifier: Modifier = Modifier) = Text(
    "Google Maps",
    modifier,
    Kiiro.type.xs.copy(fontFamily = FontFamily.SansSerif),
    if (Kiiro.colors.isDark) Color.White else attribution,
    maxLines = 1,
)
