package app.kiiro.screens.registration

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kiiro.design.Button
import app.kiiro.design.DividedColumn
import app.kiiro.design.ErrorNote
import app.kiiro.design.Expandable
import app.kiiro.design.Icon
import app.kiiro.design.Icons
import app.kiiro.design.Kiiro
import app.kiiro.design.Motion
import app.kiiro.design.Text
import app.kiiro.design.Typography
import app.kiiro.design.onPress
import app.kiiro.domain.todayInTaipei
import app.kiiro.screens.cards.CardsViewModel
import app.kiiro.screens.common.rememberLinkOpener

@Composable
fun RegistrationNotice(model: CardsViewModel = hiltViewModel()) {
    val query by model.book.collectAsStateWithLifecycle()
    val preferences by model.preferences.collectAsStateWithLifecycle()
    val cards = query?.data?.ownedCards.orEmpty()
    val pending = remember(cards) { pendingRegistrations(cards, todayInTaipei()) }
    val collapsed = preferences?.registrationsCollapsed ?: return
    var current by remember { mutableStateOf<Registration?>(null) }
    val rotation by animateFloatAsState(if (collapsed) 0f else 180f, Motion.bouncy(), label = "notice")
    val marker = Kiiro.colors.marker
    if (pending.isEmpty()) return
    Column(Modifier.fillMaxWidth().drawBehind { drawRect(marker, size = Size(4.dp.toPx(), size.height)) }.padding(start = 20.dp)) {
        Row(
            Modifier.fillMaxWidth().heightIn(min = 44.dp).onPress(action = model::toggleRegistrations),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text("${pending.size} 個活動還沒登錄", style = Kiiro.type.sm, weight = Typography.Bold)
            Icon(Icons.icon_chevron_down, Modifier.graphicsLayer { rotationZ = rotation }, size = 18.dp)
        }
        ErrorNote(model.confirming.error)
        Expandable(!collapsed) {
            DividedColumn(pending, { "${it.card.id}:${it.rule.id}" }, Modifier.heightIn(max = 256.dp).verticalScroll(rememberScrollState())) { registration ->
                RegistrationRow(registration, model.confirming.busy, model.confirming.busy && current == registration) {
                    current = registration
                    model.confirm(registration.card, registration.rule, met = true)
                }
            }
        }
    }
}

@Composable
private fun RegistrationRow(registration: Registration, disabled: Boolean, busy: Boolean, onConfirm: () -> Unit) {
    val (card, rule, until) = registration
    val openLink = rememberLinkOpener()
    Column(Modifier.padding(vertical = 8.dp), Arrangement.spacedBy(8.dp)) {
        Column {
            Text(rule.name, style = Kiiro.type.sm, weight = FontWeight.Medium)
            Text(listOfNotNull(card.name, until?.let { "到 $it" }).joinToString(" · "), style = Kiiro.type.sm, color = Kiiro.colors.muted)
        }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            rule.requirement?.url?.let { url -> Button("前往登錄", { openLink(url) }) }
            Button("已登錄", onConfirm, enabled = !disabled, busy = busy)
        }
    }
}
