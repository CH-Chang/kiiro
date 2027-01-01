package app.kiiro.screens.record

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import app.kiiro.data.model.Card
import app.kiiro.data.model.Quote
import app.kiiro.design.Button
import app.kiiro.design.Corner
import app.kiiro.design.Divider
import app.kiiro.design.Expandable
import app.kiiro.design.Kiiro
import app.kiiro.design.RollingText
import app.kiiro.design.Sheet
import app.kiiro.design.Text
import app.kiiro.design.Typography
import app.kiiro.design.formatAmount
import app.kiiro.design.onPress
import app.kiiro.screens.common.BankLogo
import app.kiiro.screens.common.CardFace
import app.kiiro.screens.common.ShareBar
import app.kiiro.screens.login.sideMarked

private const val SHORTLIST = 3

@Composable
fun CardRanking(
    cards: List<Card>,
    quotes: Map<String, Quote>,
    selectedId: String?,
    allowsBalance: Boolean,
    isRuleIgnored: (String, String) -> Boolean,
    onSelect: (String?) -> Unit,
) {
    var picking by remember { mutableStateOf(false) }
    val shown = shortlist(cards, cards.find { it.id == selectedId }, SHORTLIST)
    val best = shown.maxOfOrNull { quotes[it.id]?.saved ?: 0.0 }?.coerceAtLeast(1.0) ?: 1.0
    Column {
        if (selectedId != null && cards.none { it.id == selectedId }) {
            RankedCard(null, "已移除的卡片", quotes[selectedId], best, isBest = false, selected = true, { _ -> false }) { onSelect(selectedId) }
            Divider()
        }
        for (card in shown) {
            key(card.id) {
                val isBest = card == cards.first() && cards.size > 1 && (quotes[card.id]?.saved ?: 0.0) > 0
                RankedCard(card, card.label, quotes[card.id], best, isBest, card.id == selectedId, { isRuleIgnored(card.id, it) }) { onSelect(card.id) }
                Divider()
            }
        }
        if (allowsBalance) {
            Row(
                Modifier.fillMaxWidth().sideMarked(selectedId == null).onPress { onSelect(null) }.padding(horizontal = 12.dp, vertical = 12.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text("帳戶或餘額", weight = FontWeight.Medium)
                Text("不計算回饋", style = Kiiro.type.xs, color = Kiiro.colors.muted)
            }
        }
        if (cards.size > SHORTLIST) Button("全部 ${cards.size} 張", { picking = true }, Modifier.fillMaxWidth().padding(top = 12.dp))
    }
    if (picking) {
        CardPicker(cards, quotes, selectedId, { picking = false }) {
            picking = false
            onSelect(it)
        }
    }
}

@Composable
private fun RankedCard(
    card: Card?,
    name: String,
    quote: Quote?,
    best: Double,
    isBest: Boolean,
    selected: Boolean,
    isIgnored: (String) -> Boolean,
    onSelect: () -> Unit,
) {
    val colors = Kiiro.colors
    val saved = quote?.saved ?: 0.0
    Column(
        Modifier
            .fillMaxWidth()
            .background(if (selected) colors.ink.copy(alpha = 0.05f) else Color.Transparent)
            .sideMarked(selected)
            .onPress(action = onSelect)
            .padding(horizontal = 12.dp, vertical = 10.dp),
    ) {
        Row(horizontalArrangement = Arrangement.spacedBy(12.dp), verticalAlignment = Alignment.CenterVertically) {
            card?.let { CardFace(it.bankName, it.name, it.imageUrl, it.catalogId, Modifier.width(72.dp), thumbnail = true) }
            Column(Modifier.weight(1f), Arrangement.spacedBy(6.dp)) {
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                    Text(name, Modifier.weight(1f, fill = false), weight = FontWeight.Medium, maxLines = 1)
                    if (isBest) Badge("最划算")
                    Spacer(Modifier.weight(0.01f))
                    RollingText(formatAmount(saved), style = Kiiro.type.figure(Kiiro.type.xl))
                }
                ShareBar(saved / best, grows = false)
            }
        }
        Expandable(selected && quote != null) { quote?.let { QuoteDetails(card, it, isIgnored) } }
    }
}

@Composable
fun Badge(text: String) = Text(
    text,
    Modifier.background(Kiiro.colors.marker).padding(horizontal = 6.dp),
    Kiiro.type.xs,
    Kiiro.colors.onMarker,
    FontWeight.Medium,
)

@Composable
private fun QuoteDetails(card: Card?, quote: Quote, isIgnored: (String) -> Boolean) = Column(Modifier.padding(top = 8.dp)) {
    for (line in quote.lines) {
        val ignored = isIgnored(line.ruleId)
        val style = if (ignored) Kiiro.type.sm.copy(textDecoration = TextDecoration.LineThrough) else Kiiro.type.sm
        val color = if (ignored) Kiiro.colors.muted else Color.Unspecified
        Row(Modifier.padding(vertical = 2.dp)) {
            Text(card?.rules?.find { it.id == line.ruleId }?.name.orEmpty(), Modifier.weight(1f), style, color, maxLines = 1)
            Text("省 ${formatAmount(line.amount)}", style = style, color = color)
            if (ignored) Text(" · 帳本忽略", style = Kiiro.type.sm, color = color)
        }
    }
    if (quote.fee > 0) {
        Row(Modifier.padding(vertical = 2.dp)) {
            Text("海外手續費", Modifier.weight(1f), Kiiro.type.sm)
            Text("+${formatAmount(quote.fee)}", style = Kiiro.type.sm)
        }
    }
    if (quote.lines.isEmpty()) Text("沒有符合的回饋規則", style = Kiiro.type.sm, color = Kiiro.colors.muted)
}

@Composable
private fun CardPicker(cards: List<Card>, quotes: Map<String, Quote>, selectedId: String?, onClose: () -> Unit, onPick: (String) -> Unit) =
    Sheet("挑選卡片", onClose) {
        for ((bank, items) in cards.groupBy { it.bankName }) {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                    BankLogo(items[0].bankCode)
                    Text(bank, weight = Typography.Bold)
                }
                Divider()
                CardGrid(items) { card ->
                    val outline = if (card.id == selectedId) Modifier.border(3.dp, Kiiro.colors.marker, Corner).padding(4.dp) else Modifier
                    Column(outline.onPress { onPick(card.id) }) {
                        CardFace(card.bankName, card.name, card.imageUrl, card.catalogId)
                        Text(card.name, Modifier.padding(top = 8.dp), Kiiro.type.sm, weight = FontWeight.Medium, maxLines = 2)
                        Text("省 ${formatAmount(quotes[card.id]?.saved ?: 0.0)}", style = Kiiro.type.sm, color = Kiiro.colors.muted)
                    }
                }
            }
        }
    }

@Composable
fun <T> CardGrid(items: List<T>, cell: @Composable (T) -> Unit) = Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
    for (pair in items.chunked(2)) {
        Row(horizontalArrangement = Arrangement.spacedBy(16.dp)) {
            for (item in pair) Column(Modifier.weight(1f)) { cell(item) }
            if (pair.size == 1) Spacer(Modifier.weight(1f))
        }
    }
}
