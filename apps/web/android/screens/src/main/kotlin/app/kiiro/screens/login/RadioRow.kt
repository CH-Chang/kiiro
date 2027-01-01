package app.kiiro.screens.login

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.selection.selectable
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.composed
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.dp
import app.kiiro.design.Divider
import app.kiiro.design.Kiiro
import app.kiiro.design.Text
import app.kiiro.design.Typography

fun Modifier.sideMarked(selected: Boolean) = composed {
    val marker = Kiiro.colors.marker
    val shown by animateFloatAsState(if (selected) 1f else 0f, tween(300), label = "side")
    drawBehind { drawRect(marker, size = Size(4.dp.toPx() * shown, size.height)) }
}

@Composable
fun RadioRow(name: String, description: String, selected: Boolean, onSelect: () -> Unit) {
    Column(
        Modifier
            .fillMaxWidth()
            .sideMarked(selected)
            .selectable(selected, null, indication = null, role = Role.RadioButton, onClick = onSelect)
            .padding(horizontal = 16.dp, vertical = 16.dp),
        Arrangement.spacedBy(4.dp),
    ) {
        Text(name, weight = Typography.Bold)
        Text(description, style = Kiiro.type.sm, color = Kiiro.colors.muted)
    }
    Divider()
}
