package app.kiiro.screens.security

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import app.kiiro.data.security.SavedPasskey
import app.kiiro.data.security.SecurityStatus
import app.kiiro.design.Button
import app.kiiro.design.ButtonKind
import app.kiiro.design.DividedColumn
import app.kiiro.design.Divider
import app.kiiro.design.ErrorNote
import app.kiiro.design.FormSheet
import app.kiiro.design.IconButton
import app.kiiro.design.Icons
import app.kiiro.design.Kiiro
import app.kiiro.design.Panel
import app.kiiro.design.Text
import app.kiiro.screens.common.QueryView
import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.time.format.FormatStyle
import java.util.Locale

private sealed interface SecurityDialog {
    data object Setup : SecurityDialog
    data object SignOut : SecurityDialog
    data class Codes(val codes: List<String>) : SecurityDialog
    data class Confirm(val action: CodeAction) : SecurityDialog
}

private val dateFormat = DateTimeFormatter.ofLocalizedDate(FormatStyle.MEDIUM).withLocale(Locale.TAIWAN)

@Composable
fun AccountSecurityPanel() {
    val model = hiltViewModel<AccountSecurityViewModel>()
    var dialog by remember { mutableStateOf<SecurityDialog?>(null) }
    val close = { dialog = null }
    if (!model.isAvailable) return
    Panel("帳號安全") {
        Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
            QueryView(model.status, onRetry = model::retry) { status -> StatusView(status, model) { dialog = it } }
            ErrorNote(model.removing.error)
            Divider()
            Text("裝置遺失或懷疑帳號被盜用時,登出所有裝置並中斷所有 AI 助理。", style = Kiiro.type.sm)
            Button("登出所有裝置", { dialog = SecurityDialog.SignOut }, kind = ButtonKind.Danger)
        }
    }
    when (val current = dialog) {
        is SecurityDialog.Setup -> SetupDialog(model, close) { dialog = SecurityDialog.Codes(it) }
        is SecurityDialog.Codes -> RecoveryCodesDialog(current.codes, close)
        is SecurityDialog.Confirm -> {
            val hasPasskey = model.status?.data?.passkeys.orEmpty().any { it.rpId == model.host }
            ConfirmDialog(current.action, hasPasskey, model, close) { codes -> dialog = codes?.let(SecurityDialog::Codes) }
        }
        is SecurityDialog.SignOut -> SignOutDialog(model, close)
        null -> Unit
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun StatusView(status: SecurityStatus, model: AccountSecurityViewModel, onOpen: (SecurityDialog) -> Unit) {
    if (!status.enabled) {
        Text("登入時除了 Google 帳號,還要輸入手機驗證器的驗證碼。開啟後可以再加 Passkey,用指紋或臉部代替驗證碼。", style = Kiiro.type.sm)
        Button("開啟兩步驟驗證", { onOpen(SecurityDialog.Setup) }, kind = ButtonKind.Primary)
        return
    }
    Text("兩步驟驗證已開啟。備用碼還有 ${status.recoveryCodes} 組。", style = Kiiro.type.sm)
    if (status.passkeys.isNotEmpty()) {
        DividedColumn(status.passkeys, { it.id }) { passkey ->
            PasskeyRow(passkey, !model.removing.busy) { model.removePasskey(passkey.id) }
        }
    }
    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        if (status.canAddPasskey) Button("新增 Passkey", { onOpen(SecurityDialog.Confirm(CodeAction.Passkey)) })
        Button("更換備用碼", { onOpen(SecurityDialog.Confirm(CodeAction.Renew)) })
        Button("關閉兩步驟驗證", { onOpen(SecurityDialog.Confirm(CodeAction.Disable)) }, kind = ButtonKind.Danger)
    }
}

@Composable
private fun PasskeyRow(passkey: SavedPasskey, enabled: Boolean, onRemove: () -> Unit) = Row(
    Modifier.padding(vertical = 8.dp),
    horizontalArrangement = Arrangement.spacedBy(12.dp),
    verticalAlignment = Alignment.CenterVertically,
) {
    val created = Instant.ofEpochMilli(passkey.createdAt).atZone(ZoneId.systemDefault()).format(dateFormat)
    Column(Modifier.weight(1f)) {
        Text(passkey.name, style = Kiiro.type.sm, weight = FontWeight.Medium, maxLines = 1)
        Text("${passkey.rpId} · $created", style = Kiiro.type.xs, color = Kiiro.colors.muted, maxLines = 1)
    }
    IconButton(Icons.icon_trash_2, "移除 ${passkey.name}", onRemove, iconSize = 18.dp, enabled = enabled)
}

@Composable
private fun SignOutDialog(model: AccountSecurityViewModel, onClose: () -> Unit) {
    val action = remember { model.action() }
    FormSheet(
        "登出所有裝置",
        "全部登出",
        { action.run<Unit> { model.signOutEverywhere() } },
        onClose,
        action.busy,
        error = action.error,
        danger = true,
    ) {
        Text("包含這台裝置。AI 助理也要重新連線。")
    }
}
