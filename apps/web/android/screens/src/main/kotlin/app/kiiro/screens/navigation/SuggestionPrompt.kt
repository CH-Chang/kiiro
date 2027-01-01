package app.kiiro.screens.navigation

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kiiro.design.Button
import app.kiiro.design.ButtonKind
import app.kiiro.design.Corner
import app.kiiro.design.IconButton
import app.kiiro.design.Icons
import app.kiiro.design.Kiiro
import app.kiiro.design.Motion
import app.kiiro.design.Text
import app.kiiro.design.Typography
import app.kiiro.design.entrance
import app.kiiro.design.formatAmount
import app.kiiro.screens.nearby.GoogleMapsLabel

@Composable
fun SuggestionPrompt(model: ShellViewModel, navigator: Navigator) {
    val current by model.suggestion.collectAsStateWithLifecycle()
    val suggestion = current ?: return
    val colors = Kiiro.colors
    val shown = entrance(duration = 700, delay = 500, easing = Motion.Spring, key = suggestion)
    Column(
        Modifier
            .padding(12.dp)
            .graphicsLayer {
                alpha = shown.value.coerceIn(0f, 1f)
                translationY = (1 - shown.value) * 40.dp.toPx()
                rotationZ = -3 * (1 - shown.value)
            }
            .shadow(12.dp, Corner)
            .fillMaxWidth()
            .background(colors.surface)
            .border(1.dp, colors.line, Corner)
            .padding(16.dp),
        Arrangement.spacedBy(12.dp),
    ) {
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Column(Modifier.weight(1f)) {
                Text(suggestion.reason, style = Kiiro.type.xs, color = colors.muted)
                val amount = suggestion.amount?.let { " $${formatAmount(it)}" }.orEmpty()
                Text(suggestion.name + amount, weight = Typography.Bold, maxLines = 1)
            }
            IconButton(Icons.icon_x, "今天不用", { model.dismiss(suggestion) }, iconSize = 16.dp)
        }
        Button(
            "記這筆",
            {
                model.dismiss(suggestion)
                navigator.open(
                    Route.Record(
                        amount = suggestion.amount,
                        note = suggestion.note.ifEmpty { null },
                        cardId = suggestion.cardId,
                        channelId = suggestion.channelId,
                        paymentToolId = suggestion.paymentToolId,
                        usesBalance = suggestion.cardId == null && suggestion.paymentToolId != null,
                    ),
                )
            },
            Modifier.fillMaxWidth(),
            ButtonKind.Primary,
        )
        if (suggestion.fromGoogle) GoogleMapsLabel()
    }
}
