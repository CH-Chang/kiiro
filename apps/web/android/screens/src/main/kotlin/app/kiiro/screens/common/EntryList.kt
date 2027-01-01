package app.kiiro.screens.common

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import app.kiiro.data.model.Entry
import app.kiiro.design.Kiiro
import app.kiiro.design.MarkedText
import app.kiiro.design.Text
import app.kiiro.design.formatAmount

val Entry.title get() = note.ifEmpty { channelName }

@Composable
fun EntryRow(entry: Entry, showDate: Boolean = false, action: @Composable () -> Unit = {}) = Row(
    Modifier.padding(vertical = 10.dp),
    horizontalArrangement = Arrangement.spacedBy(8.dp),
    verticalAlignment = Alignment.CenterVertically,
) {
    val details = listOfNotNull(
        entry.date.takeIf { showDate }?.drop(5)?.replace('-', '/'),
        entry.channelName.takeIf { entry.note.isNotEmpty() },
        entry.paymentName,
    )
    Column(Modifier.weight(1f)) {
        Text(entry.title, weight = FontWeight.Medium, maxLines = 1)
        Text(details.joinToString(" · "), style = Kiiro.type.sm, color = Kiiro.colors.muted, maxLines = 1)
    }
    Column(horizontalAlignment = Alignment.End) {
        Text("$${formatAmount(entry.net)}", style = Kiiro.type.figure(Kiiro.type.lg))
        if (entry.reward > 0) MarkedText("省 ${formatAmount(entry.reward)}", Kiiro.type.sm)
    }
    action()
}
