package app.kiiro.screens.settings

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kiiro.data.model.User
import app.kiiro.data.session.DataSource
import app.kiiro.data.settings.ThemeChoice
import app.kiiro.design.Button
import app.kiiro.design.ButtonKind
import app.kiiro.design.Choice
import app.kiiro.design.DividedColumn
import app.kiiro.design.Divider
import app.kiiro.design.ErrorNote
import app.kiiro.design.FormSheet
import app.kiiro.design.IconButton
import app.kiiro.design.Icons
import app.kiiro.design.Kiiro
import app.kiiro.design.Labelled
import app.kiiro.design.Option
import app.kiiro.design.Panel
import app.kiiro.design.SwitchField
import app.kiiro.design.Text
import app.kiiro.design.TextInput
import app.kiiro.design.TextLink
import app.kiiro.screens.common.rememberLinkOpener
import app.kiiro.screens.login.InterfaceSwitch
import app.kiiro.screens.nearby.NearbyPanel
import app.kiiro.screens.security.AccountSecurityPanel
import app.kiiro.screens.security.AppLockPanel
import app.kiiro.screens.update.UpdateCheck

private const val GOOGLE_CONNECTIONS = "https://myaccount.google.com/connections"
private val themes = listOf(Option(ThemeChoice.System, "跟隨系統"), Option(ThemeChoice.Light, "淺色"), Option(ThemeChoice.Dark, "深色"))

@Composable
private fun Stack(content: @Composable () -> Unit) = Column(verticalArrangement = Arrangement.spacedBy(16.dp)) { content() }

@Composable
fun AccountPanels(user: User, model: SettingsViewModel = hiltViewModel()) {
    val openLink = rememberLinkOpener()
    val renaming = remember { model.action() }
    val leaving = remember { model.action() }
    var name by remember(user.name) { mutableStateOf(user.name) }
    Panel("個人資料") {
        Stack {
            Text(user.email, style = Kiiro.type.sm, color = Kiiro.colors.muted)
            TextInput("顯示名稱", name, { name = it }, maxLength = 100)
            ErrorNote(renaming.error)
            val isChanged = name.isNotBlank() && name.trim() != user.name
            Button("儲存名稱", { renaming.run<Unit> { model.rename(name) } }, enabled = isChanged, busy = renaming.busy)
        }
    }
    Panel("連線方式") {
        Stack {
            Text(if (model.source == DataSource.Drive) "Google Drive" else model.server, style = Kiiro.type.sm)
            Text("更換時會先登出,原本的帳目不會刪除,也不會搬到新的地方。", style = Kiiro.type.sm, color = Kiiro.colors.muted)
            Button("登出並更換連線方式", { leaving.run<Unit> { model.changeConnection() } }, enabled = !leaving.busy)
        }
    }
    Panel("帳目與登入") {
        Stack {
            val location = if (model.source == DataSource.Drive) "帳目存在你的 Google Drive,檔名是「KIIRO 帳本」。" else "帳目存在 KIIRO 伺服器。"
            Text(location, style = Kiiro.type.sm)
            TextLink("到 Google 帳號中斷 KIIRO 的連結", { openLink(GOOGLE_CONNECTIONS) })
            ErrorNote(leaving.error)
            Button("登出", { leaving.run<Unit> { model.signOut() } }, busy = leaving.busy, icon = Icons.icon_log_out)
        }
    }
}

@Composable
fun SecurityPanels(model: SettingsViewModel = hiltViewModel()) {
    var clearing by remember { mutableStateOf(false) }
    AccountSecurityPanel()
    AppLockPanel()
    Panel("這台裝置的卡片資料") {
        Stack {
            Text("卡號末四碼和到期日加密後只存在這台裝置,更換裝置時需要重新輸入。", style = Kiiro.type.sm)
            Button("清除這台裝置的卡片資料", { clearing = true }, kind = ButtonKind.Danger)
        }
    }
    if (!clearing) return
    val erasing = remember { model.action() }
    FormSheet(
        "清除卡片資料",
        "清除",
        { erasing.run<Unit>({ clearing = false }) { model.clearSecrets() } },
        { clearing = false },
        erasing.busy,
        error = erasing.error,
        danger = true,
    ) {
        Text("會刪除這台裝置上的所有末四碼和到期日,到期提醒也會停止。帳目不受影響。")
    }
}

@Composable
fun PaymentToolsPanel(model: SettingsViewModel = hiltViewModel()) {
    val tools by model.tools.collectAsStateWithLifecycle()
    val adding = remember { model.action() }
    val removing = remember { model.action() }
    var name by remember { mutableStateOf("") }
    Panel("自訂付款方式") {
        Stack {
            DividedColumn(tools, { it.id }) { tool ->
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(tool.name, Modifier.weight(1f), Kiiro.type.sm)
                    val remove = { removing.run<Unit> { model.deleteTool(tool.id) } }
                    IconButton(Icons.icon_trash_2, "刪除 ${tool.name}", remove, iconSize = 16.dp, enabled = !removing.busy)
                }
            }
            TextInput("名稱", name, { name = it }, hint = "記帳時會搭配信用卡使用", maxLength = 50)
            ErrorNote(adding.error ?: removing.error)
            Button("新增", { adding.run<Unit>({ name = "" }) { model.addTool(name) } }, enabled = name.isNotBlank(), busy = adding.busy)
        }
    }
    NearbyPanel()
}

@Composable
fun AppearancePanels(model: SettingsViewModel = hiltViewModel()) {
    val settings by model.settings.collectAsStateWithLifecycle()
    val current = settings ?: return
    Labelled("主題") { Choice(themes, current.theme, model::setTheme) }
    SwitchField("停下來時也有動畫", current.idleMotion, model::setIdleMotion, hint = "關閉後,沒有操作時畫面會保持靜止。")
    Panel("介面") {
        Stack {
            Text("目前使用原生版。登入狀態會保留,隨時可以切換回來。", style = Kiiro.type.sm)
            InterfaceSwitch()
        }
    }
}

@Composable
fun AboutPanel(model: SettingsViewModel = hiltViewModel()) {
    val context = LocalContext.current
    val openLink = rememberLinkOpener()
    val version = remember { context.packageManager.getPackageInfo(context.packageName, 0).versionName.orEmpty().removePrefix("v") }
    Stack {
        Text("版本 $version", style = Kiiro.type.figure(Kiiro.type.base))
        UpdateCheck()
        Divider()
        Row(horizontalArrangement = Arrangement.spacedBy(24.dp)) {
            TextLink("使用者條款", { openLink("${model.site}/terms") })
            TextLink("隱私權聲明", { openLink("${model.site}/privacy") })
        }
        Column {
            Text("#比特反轉計畫", style = Kiiro.type.xs, color = Kiiro.colors.muted)
            Text("Copyright © 2026 KIIRO. All rights reserved.", style = Kiiro.type.xs, color = Kiiro.colors.muted)
        }
    }
}
