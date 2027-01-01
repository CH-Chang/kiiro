package app.kiiro.screens.payments

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.os.Build
import android.provider.Settings
import androidx.activity.compose.LocalActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import androidx.lifecycle.compose.LifecycleResumeEffect
import app.kiiro.data.payments.PaymentRule
import app.kiiro.data.payments.defaultPaymentRule
import app.kiiro.design.Button
import app.kiiro.design.ButtonKind
import app.kiiro.design.DividedColumn
import app.kiiro.design.ErrorNote
import app.kiiro.design.IconButton
import app.kiiro.design.Icons
import app.kiiro.design.Kiiro
import app.kiiro.design.Panel
import app.kiiro.design.SwitchField
import app.kiiro.design.Text
import java.util.UUID

internal fun Activity.openListenerSettings() = startActivity(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS))

private fun Activity.openNotificationSettings() =
    startActivity(Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, packageName))

@Composable
fun PaymentNotificationsPanel(model: PaymentNotificationsViewModel = hiltViewModel()) {
    val activity = checkNotNull(LocalActivity.current)
    var editing by remember { mutableStateOf<PaymentRule?>(null) }
    LifecycleResumeEffect(Unit) {
        model.refresh()
        onPauseOrDispose {}
    }
    Panel(
        "監聽規則",
        action = {
            val create = { editing = defaultPaymentRule.copy(id = UUID.randomUUID().toString(), paymentToolId = "physical-card", enabled = true) }
            Button("新增規則", create, icon = Icons.icon_plus)
        },
    ) {
        Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
            Text("收到付款通知時,詢問要不要記錄。通知只在這台裝置上比對,不會上傳。", style = Kiiro.type.sm)
            if (model.access?.listening == false) {
                Marked(Kiiro.colors.marker) {
                    Text("請在系統設定允許 KIIRO 讀取通知。只會處理下方已啟用的 App。", style = Kiiro.type.sm)
                    Button("開啟通知存取設定", activity::openListenerSettings, kind = ButtonKind.Primary)
                }
            }
            if (model.access?.canPrompt == false) PromptPermission(activity, model)
            DividedColumn(model.rules, { it.id }) { rule ->
                Row(horizontalArrangement = Arrangement.spacedBy(12.dp), verticalAlignment = Alignment.CenterVertically) {
                    SwitchField(rule.name, rule.enabled, { model.save(rule.copy(enabled = it)) }, Modifier.weight(1f), enabled = !model.saving.busy)
                    IconButton(
                        Icons.icon_pencil,
                        "編輯 ${rule.name}",
                        {
                            model.saving.reset()
                            editing = rule
                        },
                        iconSize = 15.dp,
                    )
                }
            }
            ErrorNote(model.loading.error ?: model.saving.error)
        }
    }
    editing?.let { rule -> PaymentRuleDialog(rule, isNew = model.rules.none { it.id == rule.id }, model) { editing = null } }
}

@Composable
private fun PromptPermission(activity: Activity, model: PaymentNotificationsViewModel) {
    val asking = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { allowed ->
        val canAskAgain = Build.VERSION.SDK_INT >= 33 && activity.shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS)
        if (!allowed && !canAskAgain) activity.openNotificationSettings()
        model.refresh()
    }
    Marked(Kiiro.colors.marker) {
        Text("KIIRO 需要通知權限,才能詢問你。", style = Kiiro.type.sm)
        Button(
            "允許 KIIRO 傳送通知",
            {
                if (Build.VERSION.SDK_INT >= 33) asking.launch(Manifest.permission.POST_NOTIFICATIONS)
                else activity.openNotificationSettings()
            },
        )
    }
}

@Composable
internal fun Marked(color: Color, content: @Composable () -> Unit) = Column(
    Modifier
        .fillMaxWidth()
        .drawBehind { drawRect(color, size = Size(4.dp.toPx(), size.height)) }
        .padding(start = 16.dp, top = 4.dp, bottom = 4.dp),
    Arrangement.spacedBy(8.dp),
) { content() }
