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
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import app.kiiro.design.Button
import app.kiiro.design.ButtonKind
import app.kiiro.design.ErrorNote
import app.kiiro.design.Kiiro
import app.kiiro.design.Labelled
import app.kiiro.design.MarkedText
import app.kiiro.design.Text
import app.kiiro.design.TextControl
import app.kiiro.design.TextInput
import app.kiiro.design.TextLink
import app.kiiro.design.Typography
import app.kiiro.design.rise

@Composable
fun LoginScreen(server: String, model: LoginViewModel = hiltViewModel()) = Column(
    Modifier.fillMaxSize().systemBarsPadding().imePadding().verticalScroll(rememberScrollState()).padding(horizontal = 24.dp, vertical = 32.dp),
    Arrangement.Center,
) {
    HeroCard(Modifier.fillMaxWidth().height(256.dp))
    Column(Modifier.rise(0)) {
        Text("KIIRO", weight = Typography.Bold)
        Text("留白生活,", Modifier.padding(top = 16.dp), Kiiro.type.x4l, weight = Typography.Bold)
        MarkedText("螢光標記。", Kiiro.type.x4l, Typography.Bold)
        Text("一起記帳,也看清楚每張卡替你省下多少。", Modifier.padding(top = 20.dp, bottom = 32.dp), color = Kiiro.colors.muted)
    }
    Column(Modifier.rise(1), Arrangement.spacedBy(24.dp)) {
        if (model.secondFactor == null) SignIn(server, model) else SecondFactorForm(server, model)
    }
}

@Composable
private fun SignIn(server: String, model: LoginViewModel) {
    val activity = checkNotNull(LocalActivity.current)
    val links = LocalUriHandler.current
    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Text("登入並同步", weight = Typography.Bold)
        Text("可和家人、室友共用帳本。", style = Kiiro.type.sm, color = Kiiro.colors.muted)
        Button("使用 Google 登入", { model.signIn(server, activity) }, kind = ButtonKind.Primary, busy = model.signingIn.busy)
    }
    Column {
        Text("登入即表示你同意使用者條款,並已閱讀隱私權聲明。", style = Kiiro.type.xs, color = Kiiro.colors.muted)
        Row(horizontalArrangement = Arrangement.spacedBy(24.dp)) {
            TextLink("使用者條款", { links.openUri("$server/terms") })
            TextLink("隱私權聲明", { links.openUri("$server/privacy") })
        }
    }
    ErrorNote(model.signingIn.error)
    Column {
        Text(server, style = Kiiro.type.xs, color = Kiiro.colors.muted)
        TextLink("更換連線方式", model::changeServer)
    }
}

@Composable
private fun SecondFactorForm(server: String, model: LoginViewModel) {
    var code by remember { mutableStateOf("") }
    val verify = { model.verify(server, code) }
    Text("兩步驟驗證", weight = Typography.Bold)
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
    ErrorNote(model.verifying.error)
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        Button("驗證", verify, kind = ButtonKind.Primary, enabled = code.isNotBlank(), busy = model.verifying.busy)
        Button("返回", model::cancelSecondFactor, kind = ButtonKind.Quiet, enabled = !model.verifying.busy)
    }
}

@Composable
fun ConnectionScreen(model: LoginViewModel = hiltViewModel()) {
    var address by remember { mutableStateOf("") }
    Column(
        Modifier.fillMaxSize().systemBarsPadding().imePadding().verticalScroll(rememberScrollState()).padding(horizontal = 24.dp, vertical = 32.dp),
        Arrangement.spacedBy(24.dp, Alignment.CenterVertically),
    ) {
        Column(Modifier.rise(0), Arrangement.spacedBy(12.dp)) {
            Text("KIIRO", weight = Typography.Bold)
            MarkedText("帳要記在哪裡?", Kiiro.type.x3l, Typography.Bold)
            Text("輸入你的 KIIRO 伺服器。要用 Google Drive 請切換到網頁版。", style = Kiiro.type.sm, color = Kiiro.colors.muted)
        }
        TextInput(
            "伺服器網址",
            address,
            {
                address = it
                model.connecting.reset()
            },
            Modifier.rise(1),
            hint = "只支援 https",
            placeholder = "kiiro.example.com",
            keyboard = KeyboardOptions(KeyboardCapitalization.None, autoCorrectEnabled = false, keyboardType = KeyboardType.Uri),
        )
        ErrorNote(model.connecting.error)
        Button("測試並繼續", { model.connect(address) }, Modifier.fillMaxWidth().rise(2), ButtonKind.Primary, address.isNotBlank(), model.connecting.busy)
        InterfaceSwitch(Modifier.rise(3))
    }
}
