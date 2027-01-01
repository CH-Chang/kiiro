package app.kiiro.screens.payments

import android.Manifest
import android.os.Build
import androidx.activity.compose.LocalActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import app.kiiro.data.nearby.LocationReader
import app.kiiro.data.payments.PaymentNotifications
import app.kiiro.data.settings.SettingsStore
import app.kiiro.design.Button
import app.kiiro.design.ButtonKind
import app.kiiro.design.Divider
import app.kiiro.design.ErrorNote
import app.kiiro.design.Kiiro
import app.kiiro.design.MarkedText
import app.kiiro.design.Text
import app.kiiro.design.Typography
import app.kiiro.design.rise
import app.kiiro.screens.common.ActionViewModel
import dagger.hilt.android.lifecycle.HiltViewModel
import javax.inject.Inject
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn

private val permissions = listOf(
    "傳送通知" to "收到付款通知時,詢問你要不要記錄。",
    "位置" to "在常去的店家附近,提醒你記帳。去過的位置只存在這台裝置。",
    "讀取通知" to "辨識付款金額。只比對你啟用的 App,內容不會上傳。",
)

private val locationPermissions = arrayOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION)

@HiltViewModel
class PermissionsViewModel @Inject constructor(
    private val settings: SettingsStore,
    private val location: LocationReader,
    private val notifications: PaymentNotifications,
) : ActionViewModel() {
    val finished = settings.settings.map { it.permissionsAsked }.stateIn(viewModelScope, SharingStarted.Eagerly, null)
    val finishing = action()

    fun finish(openListenerSettings: () -> Unit) = finishing.run<Unit> {
        val allowed = location.isAllowed
        settings.updatePreferences { if (allowed) it.copy(locationEnabled = true) else it.copy(locationEnabled = false, visits = emptyList()) }
        if (!notifications.access().listening) openListenerSettings()
        settings.finishPermissions()
    }

    fun skip() = finishing.run<Unit> { settings.finishPermissions() }
}

@Composable
fun PermissionsGate(content: @Composable () -> Unit) {
    val model = hiltViewModel<PermissionsViewModel>()
    val finished by model.finished.collectAsStateWithLifecycle()
    when (finished) {
        true -> content()
        false -> PermissionsPage(model)
        null -> Unit
    }
}

@Composable
private fun PermissionsPage(model: PermissionsViewModel) {
    val activity = checkNotNull(LocalActivity.current)
    val askingLocation = rememberLauncherForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) {
        model.finish(activity::openListenerSettings)
    }
    val askingNotifications = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) {
        askingLocation.launch(locationPermissions)
    }
    val start = {
        if (Build.VERSION.SDK_INT >= 33) askingNotifications.launch(Manifest.permission.POST_NOTIFICATIONS)
        else askingLocation.launch(locationPermissions)
    }
    Column(
        Modifier.fillMaxSize().systemBarsPadding().verticalScroll(rememberScrollState()).padding(horizontal = 24.dp, vertical = 32.dp),
        Arrangement.spacedBy(24.dp, Alignment.CenterVertically),
    ) {
        Column(Modifier.rise(0), Arrangement.spacedBy(12.dp)) {
            Text("KIIRO", weight = Typography.Bold)
            MarkedText("讓記帳更省事", Kiiro.type.x3l, Typography.Bold)
            Text("KIIRO 會依序詢問這些權限,不允許也能記帳,之後可以在設定裡更改。", style = Kiiro.type.sm, color = Kiiro.colors.muted)
        }
        Column(Modifier.rise(1)) {
            Divider()
            for ((name, reason) in permissions) {
                Column(Modifier.padding(vertical = 16.dp), Arrangement.spacedBy(4.dp)) {
                    Text(name, weight = Typography.Bold)
                    Text(reason, style = Kiiro.type.sm, color = Kiiro.colors.muted)
                }
                Divider()
            }
        }
        Text(
            "最後會打開系統的通知存取設定,請開啟 KIIRO。如果無法開啟,先到 KIIRO 的應用程式資訊,在右上角選單選「允許受限制的設定」。",
            Modifier.rise(2),
            Kiiro.type.sm,
            Kiiro.colors.muted,
        )
        ErrorNote(model.finishing.error)
        Column(Modifier.rise(3), Arrangement.spacedBy(8.dp)) {
            Button("開始設定", start, Modifier.fillMaxWidth(), ButtonKind.Primary, busy = model.finishing.busy)
            Button("略過", model::skip, Modifier.fillMaxWidth(), ButtonKind.Quiet, enabled = !model.finishing.busy)
        }
    }
}
