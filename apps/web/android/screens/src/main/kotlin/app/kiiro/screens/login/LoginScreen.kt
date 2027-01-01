package app.kiiro.screens.login

import androidx.activity.compose.LocalActivity
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import app.kiiro.data.session.SecondFactor
import app.kiiro.data.settings.ConnectionMode
import app.kiiro.data.settings.Settings
import app.kiiro.design.Button
import app.kiiro.design.ButtonKind
import app.kiiro.design.ErrorNote
import app.kiiro.design.Icons
import app.kiiro.design.Kiiro
import app.kiiro.design.Labelled
import app.kiiro.design.MarkedText
import app.kiiro.design.Text
import app.kiiro.design.TextControl
import app.kiiro.design.TextInput
import app.kiiro.design.TextLink
import app.kiiro.design.Typography
import app.kiiro.design.rise
import app.kiiro.screens.common.PUBLIC_SITE
import app.kiiro.screens.common.rememberLinkOpener

private val connections = listOf(
    Triple(ConnectionMode.Server, "連線到伺服器", "自己架設或部署在 Cloudflare 的 KIIRO,可以共用帳本。"),
    Triple(ConnectionMode.Drive, "Google Drive", "不需要伺服器,帳目存成你自己的試算表,適合個人使用。"),
)

@Composable
fun LoginScreen(settings: Settings, model: LoginViewModel = hiltViewModel()) = Column(
    Modifier.fillMaxSize().systemBarsPadding().imePadding().verticalScroll(rememberScrollState()).padding(horizontal = 24.dp, vertical = 32.dp),
    Arrangement.Center,
) {
    HeroCard(settings.idleMotion, Modifier.fillMaxWidth().height(256.dp))
    Column(Modifier.rise(0)) {
        Text("KIIRO", weight = Typography.Bold)
        Text("留白生活,", Modifier.padding(top = 16.dp), Kiiro.type.x4l, weight = Typography.Bold)
        MarkedText("螢光標記。", Kiiro.type.x4l, Typography.Bold)
        Text("一起記帳,也看清楚每張卡替你省下多少。", Modifier.padding(top = 20.dp, bottom = 32.dp), color = Kiiro.colors.muted)
    }
    Column(Modifier.rise(1), Arrangement.spacedBy(24.dp)) {
        val factor = model.secondFactor
        if (factor == null) SignIn(settings.serverUrl, settings.mode, model) else SecondFactorForm(settings.serverUrl, factor, model)
    }
}

@Composable
private fun SignIn(server: String, mode: ConnectionMode, model: LoginViewModel) {
    val activity = checkNotNull(LocalActivity.current)
    val openLink = rememberLinkOpener()
    val site = if (mode == ConnectionMode.Drive) PUBLIC_SITE else server
    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        if (mode == ConnectionMode.Drive) {
            Text("只存在我的 Google Drive", weight = Typography.Bold)
            Text("帳目存成你自己的試算表,適合個人使用。KIIRO 只能存取自己建立的檔案。", style = Kiiro.type.sm, color = Kiiro.colors.muted)
            Button("連接 Google Drive", { model.openDrive(activity) }, busy = model.signingIn.busy, icon = Icons.icon_hard_drive)
        } else {
            Text("登入並同步", weight = Typography.Bold)
            Text("可和家人、室友共用帳本。", style = Kiiro.type.sm, color = Kiiro.colors.muted)
            Button("使用 Google 登入", { model.signIn(server, activity) }, kind = ButtonKind.Primary, busy = model.signingIn.busy)
        }
    }
    Column {
        Text("登入即表示你同意使用者條款,並已閱讀隱私權聲明。", style = Kiiro.type.xs, color = Kiiro.colors.muted)
        Row(horizontalArrangement = Arrangement.spacedBy(24.dp)) {
            TextLink("使用者條款", { openLink("$site/terms") })
            TextLink("隱私權聲明", { openLink("$site/privacy") })
        }
    }
    ErrorNote(model.signingIn.error ?: model.connecting.error)
    Column {
        if (mode == ConnectionMode.Server) Text(server, style = Kiiro.type.xs, color = Kiiro.colors.muted)
        TextLink("更換連線方式", model::changeConnection)
    }
    InterfaceSwitch()
}

@Composable
private fun SecondFactorForm(server: String, factor: SecondFactor, model: LoginViewModel) {
    val activity = checkNotNull(LocalActivity.current)
    val busy = model.verifying.busy || model.usingPasskey.busy
    val hasPasskey = factor.passkey != null
    var code by remember { mutableStateOf("") }
    val verify = { if (!busy && code.isNotBlank()) model.verify(server, code) }
    Text("兩步驟驗證", weight = Typography.Bold)
    if (hasPasskey) {
        Button("使用 Passkey", { model.usePasskey(server, activity) }, kind = ButtonKind.Primary, enabled = !busy, busy = model.usingPasskey.busy)
    }
    Labelled("驗證碼", hint = "驗證器 App 的 6 位數,或一組備用碼") {
        TextControl(
            value = code,
            onChange = { code = it },
            label = "驗證碼",
            maxLength = 40,
            keyboard = KeyboardOptions(KeyboardCapitalization.None, autoCorrectEnabled = false, imeAction = ImeAction.Go),
            actions = KeyboardActions(onGo = { verify() }),
        )
    }
    ErrorNote(model.verifying.error ?: model.usingPasskey.error)
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        val kind = if (hasPasskey) ButtonKind.Secondary else ButtonKind.Primary
        Button("驗證", verify, kind = kind, enabled = code.isNotBlank() && !busy, busy = model.verifying.busy)
        Button("返回", model::cancelSecondFactor, kind = ButtonKind.Quiet, enabled = !busy)
    }
}

@Composable
fun ConnectionScreen(savedAddress: String, model: LoginViewModel = hiltViewModel()) {
    var mode by remember { mutableStateOf(ConnectionMode.Server) }
    var address by remember { mutableStateOf(savedAddress) }
    val isServer = mode == ConnectionMode.Server
    Column(
        Modifier.fillMaxSize().systemBarsPadding().imePadding().verticalScroll(rememberScrollState()).padding(horizontal = 24.dp, vertical = 32.dp),
        Arrangement.spacedBy(24.dp, Alignment.CenterVertically),
    ) {
        Column(Modifier.rise(0), Arrangement.spacedBy(12.dp)) {
            Text("KIIRO", weight = Typography.Bold)
            MarkedText("帳要記在哪裡?", Kiiro.type.x3l, Typography.Bold)
            Text("之後可以在設定裡更換。", style = Kiiro.type.sm, color = Kiiro.colors.muted)
        }
        Column(Modifier.rise(1)) {
            for ((value, name, description) in connections) RadioRow(name, description, value == mode) { mode = value }
        }
        if (isServer) TextInput(
            "伺服器網址",
            address,
            {
                address = it
                model.connecting.reset()
            },
            Modifier.rise(2),
            hint = "只支援 https",
            placeholder = "kiiro.example.com",
            keyboard = KeyboardOptions(KeyboardCapitalization.None, autoCorrectEnabled = false, keyboardType = KeyboardType.Uri),
        )
        ErrorNote(model.connecting.error)
        Button(
            if (isServer) "測試並繼續" else "繼續",
            { if (isServer) model.connect(address) else model.useDrive() },
            Modifier.fillMaxWidth().rise(3),
            ButtonKind.Primary,
            !isServer || address.isNotBlank(),
            model.connecting.busy,
        )
        InterfaceSwitch(Modifier.rise(4))
    }
}
