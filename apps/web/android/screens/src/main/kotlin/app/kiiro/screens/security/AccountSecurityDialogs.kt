package app.kiiro.screens.security

import android.content.ClipData
import android.os.PersistableBundle
import androidx.activity.compose.LocalActivity
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.ClipEntry
import androidx.compose.ui.platform.LocalClipboard
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import app.kiiro.data.security.TotpSetup
import app.kiiro.design.Button
import app.kiiro.design.ButtonKind
import app.kiiro.design.Corner
import app.kiiro.design.ErrorNote
import app.kiiro.design.FormSheet
import app.kiiro.design.Icons
import app.kiiro.design.Kiiro
import app.kiiro.design.Loading
import app.kiiro.design.Sheet
import app.kiiro.design.Text
import app.kiiro.design.TextInput
import app.kiiro.design.TextLink
import app.kiiro.design.Typography
import app.kiiro.screens.ledgers.QrCode
import kotlinx.coroutines.launch

private const val SENSITIVE = "android.content.extra.IS_SENSITIVE"

@Composable
internal fun SetupDialog(model: AccountSecurityViewModel, onClose: () -> Unit, onEnabled: (List<String>) -> Unit) {
    val loading = remember { model.action() }
    val enabling = remember { model.action() }
    var setup by remember { mutableStateOf<TotpSetup?>(null) }
    var code by remember { mutableStateOf("") }
    LaunchedEffect(Unit) { loading.run({ setup = it }) { model.beginTotp() } }
    FormSheet(
        "開啟兩步驟驗證",
        "開啟",
        { setup?.let { current -> enabling.run(onEnabled) { model.enableTotp(current, code) } } },
        onClose,
        enabling.busy,
        setup != null && code.isNotBlank(),
        enabling.error,
    ) {
        val current = setup
        ErrorNote(loading.error)
        if (current != null) TotpGuide(current) else if (loading.error == null) Loading()
        TextInput("驗證碼", code, { code = it }, maxLength = 10, keyboard = KeyboardOptions(keyboardType = KeyboardType.Number))
    }
}

@Composable
private fun TotpGuide(setup: TotpSetup) = Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
    val links = LocalUriHandler.current
    var error by remember { mutableStateOf<String?>(null) }
    val open: () -> Unit = {
        try {
            links.openUri(setup.uri)
        } catch (_: IllegalArgumentException) {
            error = "這台裝置沒有可用的驗證器 App"
        }
    }
    Text("用 Google Authenticator 等驗證器 App 掃描,再輸入畫面上的 6 位數。", style = Kiiro.type.sm)
    QrCode(setup.uri, "驗證器設定條碼")
    TextLink("在這台裝置的驗證器開啟", open)
    ErrorNote(error)
    Column {
        Text("無法掃描時,手動輸入金鑰:", style = Kiiro.type.sm, color = Kiiro.colors.muted)
        SelectionContainer { Text(setup.secret.chunked(4).joinToString(" "), style = Kiiro.type.sm, weight = Typography.Bold) }
    }
}

@Composable
internal fun RecoveryCodesDialog(codes: List<String>, onClose: () -> Unit) = Sheet("備用碼", onClose, swipeable = false) {
    val clipboard = LocalClipboard.current
    val scope = rememberCoroutineScope()
    var copied by remember { mutableStateOf(false) }
    val copy: () -> Unit = {
        scope.launch {
            val clip = ClipData.newPlainText("備用碼", codes.joinToString("\n"))
            clip.description.extras = PersistableBundle().apply { putBoolean(SENSITIVE, true) }
            clipboard.setClipEntry(ClipEntry(clip))
            copied = true
        }
    }
    Text("手機遺失時,用備用碼登入。每組只能用一次,請存在安全的地方;關閉後就看不到了。", style = Kiiro.type.sm)
    SelectionContainer {
        Column(Modifier.fillMaxWidth().background(Kiiro.colors.sunken, Corner).padding(16.dp), Arrangement.spacedBy(4.dp)) {
            for (code in codes) Text(code, style = Kiiro.type.figure(Kiiro.type.base))
        }
    }
    Row(Modifier.fillMaxWidth(), Arrangement.spacedBy(8.dp, Alignment.End)) {
        Button(if (copied) "已複製" else "複製", copy, icon = if (copied) Icons.icon_check else Icons.icon_copy)
        Button("我已存好", onClose, kind = ButtonKind.Primary)
    }
}

@Composable
internal fun ConfirmDialog(
    action: CodeAction,
    hasPasskey: Boolean,
    model: AccountSecurityViewModel,
    onClose: () -> Unit,
    onDone: (List<String>?) -> Unit,
) {
    val activity = checkNotNull(LocalActivity.current)
    val confirming = remember { model.action() }
    val disabling = remember { model.action() }
    var code by remember { mutableStateOf("") }
    var name by remember { mutableStateOf("") }
    FormSheet(
        action.title,
        action.submit,
        {
            disabling.reset()
            confirming.run(onDone) { model.confirm(action, name, code, activity) }
        },
        onClose,
        confirming.busy,
        code.isNotBlank() && (action != CodeAction.Passkey || name.isNotBlank()) && !disabling.busy,
        confirming.error ?: disabling.error,
        action == CodeAction.Disable,
    ) {
        Text(action.description, style = Kiiro.type.sm)
        if (action == CodeAction.Disable && hasPasskey) {
            val disable = {
                confirming.reset()
                disabling.run<Unit>({ onClose() }) { model.disableWithPasskey(activity) }
            }
            Button("改用 Passkey 驗證", disable, enabled = !confirming.busy, busy = disabling.busy)
        }
        if (action == CodeAction.Passkey) TextInput("名稱", name, { name = it }, hint = "例如:我的筆電", maxLength = 50)
        TextInput(
            "驗證碼",
            code,
            { code = it },
            hint = "驗證器 App 的 6 位數,或一組備用碼",
            maxLength = 40,
            keyboard = KeyboardOptions(KeyboardCapitalization.None, autoCorrectEnabled = false),
        )
    }
}
