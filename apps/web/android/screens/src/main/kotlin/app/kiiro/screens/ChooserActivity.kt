package app.kiiro.screens

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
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
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import app.kiiro.data.settings.AppInterface
import app.kiiro.data.settings.AppInterfaceStore
import app.kiiro.design.Button
import app.kiiro.design.ButtonKind
import app.kiiro.design.Kiiro
import app.kiiro.design.KiiroTheme
import app.kiiro.design.MarkedText
import app.kiiro.design.PaperBackground
import app.kiiro.design.Text
import app.kiiro.design.Typography
import app.kiiro.design.rise
import app.kiiro.screens.login.RadioRow

private val descriptions = listOf(
    Triple(AppInterface.Native, "原生版", "專為 Android 重寫,開啟和操作更快。需要連線到 KIIRO 伺服器。"),
    Triple(AppInterface.Web, "網頁版", "和瀏覽器相同的介面,功能最完整,支援 Google Drive。"),
)

class ChooserActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            KiiroTheme {
                PaperBackground { Choices { AppInterfaceStore(applicationContext).switchTo(it, this) } }
            }
        }
    }
}

@Composable
private fun Choices(onChoose: (AppInterface) -> Unit) {
    var choice by remember { mutableStateOf(AppInterface.Native) }
    Column(
        Modifier.fillMaxSize().systemBarsPadding().verticalScroll(rememberScrollState()).padding(horizontal = 24.dp, vertical = 32.dp),
        Arrangement.spacedBy(24.dp, Alignment.CenterVertically),
    ) {
        Column(Modifier.rise(0), Arrangement.spacedBy(12.dp)) {
            Text("KIIRO", weight = Typography.Bold)
            MarkedText("想用哪個介面?", Kiiro.type.x3l, Typography.Bold)
            Text("之後可以在設定裡切換。", style = Kiiro.type.sm, color = Kiiro.colors.muted)
        }
        Column(Modifier.rise(1)) {
            for ((value, name, description) in descriptions) RadioRow(name, description, value == choice) { choice = value }
        }
        Button("繼續", { onChoose(choice) }, Modifier.fillMaxWidth().rise(2), ButtonKind.Primary)
    }
}
