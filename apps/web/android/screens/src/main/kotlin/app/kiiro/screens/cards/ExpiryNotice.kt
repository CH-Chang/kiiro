package app.kiiro.screens.cards

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kiiro.design.DividedColumn
import app.kiiro.design.Icon
import app.kiiro.design.Icons
import app.kiiro.design.Kiiro
import app.kiiro.design.Text
import app.kiiro.design.onPress
import app.kiiro.domain.ExpiryLevel
import app.kiiro.domain.expiryStatus
import app.kiiro.domain.todayInTaipei
import app.kiiro.screens.navigation.Navigator
import app.kiiro.screens.navigation.Route

@Composable
fun ExpiryNotice(navigator: Navigator, model: CardsViewModel = hiltViewModel(), onOpen: (String) -> Unit = { navigator.open(Route.Cards(it)) }) {
    val query by model.book.collectAsStateWithLifecycle()
    val saved by model.cardSecrets.collectAsStateWithLifecycle()
    val secrets = saved.orEmpty()
    val cards = query?.data?.ownedCards.orEmpty()
    val expiring = remember(cards, secrets) {
        val today = todayInTaipei()
        cards.mapNotNull { card -> secrets[card.id]?.expiry?.takeIf { it.isNotEmpty() }?.let { card to expiryStatus(it, today) } }
            .filter { (_, status) -> status.level != ExpiryLevel.Valid }
            .sortedBy { (_, status) -> status.daysLeft }
    }
    val marker = Kiiro.colors.marker
    if (expiring.isEmpty()) return
    DividedColumn(expiring, Modifier.drawBehind { drawRect(marker, size = Size(4.dp.toPx(), size.height)) }.padding(start = 20.dp)) { (card, status) ->
        Row(
            Modifier.heightIn(min = 48.dp).onPress { onOpen(card.id) },
            horizontalArrangement = Arrangement.spacedBy(12.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            val isExpired = status.daysLeft < 0
            Icon(Icons.icon_calendar_clock, size = 18.dp)
            Text(card.label, Modifier.weight(1f), Kiiro.type.sm, weight = FontWeight.Medium, maxLines = 1)
            Text(
                if (isExpired) "已到期" else "${status.daysLeft} 天後到期",
                style = Kiiro.type.sm,
                color = if (isExpired) Kiiro.colors.danger else Color.Unspecified,
            )
        }
    }
}
