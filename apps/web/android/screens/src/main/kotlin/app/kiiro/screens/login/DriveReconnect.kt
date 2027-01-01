package app.kiiro.screens.login

import android.app.Activity
import androidx.activity.compose.LocalActivity
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kiiro.data.api.Gateway
import app.kiiro.data.drive.DriveAccess
import app.kiiro.design.Button
import app.kiiro.design.ButtonKind
import app.kiiro.design.Divider
import app.kiiro.design.ErrorNote
import app.kiiro.design.Kiiro
import app.kiiro.design.Text
import app.kiiro.screens.common.ActionViewModel
import dagger.hilt.android.lifecycle.HiltViewModel
import javax.inject.Inject

@HiltViewModel
class DriveReconnectViewModel @Inject constructor(private val access: DriveAccess, private val gateway: Gateway) : ActionViewModel() {
    val needed = access.needsReconnect
    val reconnecting = action()

    fun reconnect(activity: Activity) = reconnecting.run<Unit>({ gateway.refresh() }) { access.authorize(activity::askConsent) }
}

@Composable
fun DriveReconnect(model: DriveReconnectViewModel = hiltViewModel()) {
    val activity = checkNotNull(LocalActivity.current)
    val needed by model.needed.collectAsStateWithLifecycle()
    if (!needed) return
    Column(Modifier.background(Kiiro.colors.marker.copy(alpha = 0.2f))) {
        Column(Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 8.dp), Arrangement.spacedBy(8.dp)) {
            Text("Google Drive 連線已過期,重新連接後才能讀取和儲存。", style = Kiiro.type.sm)
            Button("重新連接", { model.reconnect(activity) }, kind = ButtonKind.Primary, busy = model.reconnecting.busy)
            ErrorNote(model.reconnecting.error)
        }
        Divider()
    }
}
