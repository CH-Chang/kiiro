package app.kiiro.screens.navigation

import androidx.activity.compose.BackHandler
import androidx.activity.compose.LocalActivity
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import app.kiiro.design.Button
import app.kiiro.design.ButtonKind
import app.kiiro.design.LocalLocked
import app.kiiro.design.Sheet

@Composable
fun LeavePrompt(enabled: Boolean = true) {
    val activity = checkNotNull(LocalActivity.current)
    var leaving by remember { mutableStateOf(false) }
    BackHandler(enabled) { leaving = true }
    if (!leaving || LocalLocked.current) return
    Sheet("離開 KIIRO?", { leaving = false }) {
        Row(Modifier.fillMaxWidth(), Arrangement.spacedBy(8.dp, Alignment.End)) {
            Button("取消", { leaving = false })
            Button("離開", { activity.finish() }, kind = ButtonKind.Primary)
        }
    }
}
