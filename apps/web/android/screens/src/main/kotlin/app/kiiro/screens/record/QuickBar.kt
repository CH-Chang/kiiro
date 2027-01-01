package app.kiiro.screens.record

import androidx.compose.foundation.background
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kiiro.design.Corner
import app.kiiro.design.Icon
import app.kiiro.design.IconButton
import app.kiiro.design.Icons
import app.kiiro.design.Kiiro
import app.kiiro.design.LocalContentColor
import app.kiiro.design.PlainTextField
import app.kiiro.design.loop
import app.kiiro.domain.todayInTaipei
import app.kiiro.screens.navigation.Navigator
import app.kiiro.screens.navigation.ShellViewModel
import androidx.compose.runtime.CompositionLocalProvider

@Composable
fun QuickBar(model: ShellViewModel, navigator: Navigator) {
    val book by model.book.collectAsStateWithLifecycle()
    val focus = LocalFocusManager.current
    val colors = Kiiro.colors
    val interaction = remember { MutableInteractionSource() }
    val focused by interaction.collectIsFocusedAsState()
    var text by rememberSaveable { mutableStateOf("") }
    var submitted by remember { mutableStateOf<String?>(null) }
    val submit = { submitted = text }

    LaunchedEffect(submitted, book) {
        val entry = submitted ?: return@LaunchedEffect
        val loaded = book ?: return@LaunchedEffect
        submitted = null
        text = ""
        focus.clearFocus()
        navigator.open(parseQuickEntry(entry, loaded, todayInTaipei()))
    }

    Row(
        Modifier
            .fillMaxWidth()
            .background(colors.surface)
            .drawBehind {
                if (focused) drawRect(colors.marker, size = Size(size.width, 3.dp.toPx()))
                else drawRect(colors.line, size = Size(size.width, 1.dp.toPx()))
            }
            .navigationBarsPadding()
            .padding(start = 16.dp, top = 4.dp, end = 4.dp, bottom = 4.dp),
        horizontalArrangement = Arrangement.spacedBy(8.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        ScribblingPencil()
        PlainTextField(
            value = text,
            onChange = { text = it },
            modifier = Modifier.weight(1f).padding(vertical = 11.dp),
            label = "快速記帳",
            placeholder = "輸入 185 午餐 line",
            keyboard = KeyboardOptions(imeAction = ImeAction.Go),
            actions = KeyboardActions(onGo = { submit() }),
            interaction = interaction,
        )
        CompositionLocalProvider(LocalContentColor provides colors.onMarker) {
            IconButton(Icons.icon_plus, "記一筆", submit, Modifier.background(colors.marker, Corner))
        }
    }
}

private val scribble = listOf(
    floatArrayOf(0f, 0f, 0f, 0f),
    floatArrayOf(0.03f, -14f, 2f, -1f),
    floatArrayOf(0.06f, 10f, 4f, 1f),
    floatArrayOf(0.09f, -14f, 2f, -1f),
    floatArrayOf(0.12f, 0f, 0f, 0f),
)

@Composable
private fun ScribblingPencil() {
    val phase = loop(9_000, delay = 3_000)
    Box(
        Modifier.graphicsLayer {
            val next = scribble.indexOfFirst { it[0] >= phase.value }
            if (next < 1) return@graphicsLayer
            val from = scribble[next - 1]
            val to = scribble[next]
            val share = (phase.value - from[0]) / (to[0] - from[0])
            rotationZ = from[1] + (to[1] - from[1]) * share
            translationX = (from[2] + (to[2] - from[2]) * share).dp.toPx()
            translationY = (from[3] + (to[3] - from[3]) * share).dp.toPx()
        },
    ) {
        Icon(Icons.icon_pencil, size = 15.dp, color = Kiiro.colors.muted)
    }
}
