package app.kiiro.screens.cards

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import app.kiiro.data.model.Card
import app.kiiro.data.repository.Book
import app.kiiro.design.Divider
import app.kiiro.design.Kiiro
import app.kiiro.design.Loading
import app.kiiro.design.Option
import app.kiiro.design.Panel
import app.kiiro.design.SelectInput
import app.kiiro.design.Text
import app.kiiro.design.TextInput
import app.kiiro.design.formatAmount
import app.kiiro.design.onPress
import app.kiiro.domain.Purchase
import app.kiiro.domain.calculateRewards
import app.kiiro.domain.includeSubcategories
import app.kiiro.domain.todayInTaipei
import app.kiiro.screens.common.categoryOptions
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

private val nameWidth = 96.dp
private val rewardWidth = 104.dp
private val headerHeight = 52.dp
private val rowHeight = 41.dp

private data class ComparisonRow(val name: String, val rewards: List<Double>) {
    val best = rewards.maxOrNull() ?: 0.0
}

private class Comparison(val cards: List<Card>, val rows: List<ComparisonRow>)

private fun compare(cards: List<Card>, book: Book, amount: Double, toolId: String): Comparison {
    val today = todayInTaipei()
    val resolved = cards.map { it.rewards.includeSubcategories(book.categoryLinks) }
    val rows = categoryOptions(book.categories).map { (id, name) ->
        val purchase = Purchase(amount, today, toolId, overseas = false, categoryId = id)
        ComparisonRow(name, resolved.map { card -> if (amount > 0) card.calculateRewards(purchase).sumOf { it.amount } else 0.0 })
    }
    return Comparison(cards, rows)
}

@Composable
fun CardComparison(all: List<Card>, book: Book, onSelect: (String) -> Unit) {
    var amount by remember { mutableStateOf("1000") }
    var toolId by remember { mutableStateOf(if (all.any { it.isCard }) "physical-card" else "ipass-money") }
    val usable = book.tools.filter { it.sources.isNotEmpty() }
    val comparison by produceState<Comparison?>(null, all, book, amount, toolId) {
        value = withContext(Dispatchers.Default) {
            val sources = usable.find { it.id == toolId }?.sources.orEmpty()
            compare(all.filter { it.kind in sources }, book, amount.toDoubleOrNull() ?: 0.0, toolId)
        }
    }
    Panel("哪張卡在哪裡划算") {
        Row(Modifier.padding(bottom = 16.dp), Arrangement.spacedBy(16.dp)) {
            TextInput(
                "一筆刷",
                amount,
                { text -> amount = text.filter { it.isDigit() || it == '.' } },
                Modifier.weight(1f),
                maxLength = 9,
                keyboard = KeyboardOptions(keyboardType = KeyboardType.Decimal),
            )
            SelectInput("用什麼付", usable.map { Option(it.id, it.name) }, toolId, { toolId = it }, Modifier.weight(1f))
        }
        comparison?.let { ComparisonTable(it.cards, it.rows, onSelect) } ?: Loading()
        Text(
            "數字是省下的元數,依今天的規則試算,不含本月已用掉的上限與累積消費。",
            Modifier.padding(top = 8.dp),
            Kiiro.type.xs,
            Kiiro.colors.muted,
        )
    }
}

@Composable
private fun ComparisonTable(cards: List<Card>, rows: List<ComparisonRow>, onSelect: (String) -> Unit) = Row {
    Column(Modifier.width(nameWidth)) {
        HeaderCell("類別", Modifier.width(nameWidth), Alignment.BottomStart)
        for (row in rows) {
            Box(Modifier.height(rowHeight), contentAlignment = Alignment.CenterStart) {
                Text(row.name, style = Kiiro.type.sm, weight = FontWeight.Medium, maxLines = 1)
            }
            Divider()
        }
    }
    LazyRow {
        itemsIndexed(cards, { _, card -> card.id }) { index, card ->
            Column(Modifier.width(rewardWidth)) {
                HeaderCell(card.name, Modifier.width(rewardWidth).onPress { onSelect(card.id) }, Alignment.BottomEnd)
                for (row in rows) {
                    RewardCell(row.rewards[index], row.best)
                    Divider()
                }
            }
        }
    }
}

@Composable
private fun HeaderCell(text: String, modifier: Modifier, alignment: Alignment) = Column(modifier) {
    Box(Modifier.width(rewardWidth).height(headerHeight).padding(8.dp), contentAlignment = alignment) {
        Text(text, style = Kiiro.type.sm, weight = FontWeight.Medium, maxLines = 2)
    }
    Box(Modifier.width(rewardWidth).height(2.dp).background(Kiiro.colors.ink))
}

@Composable
private fun RewardCell(reward: Double, best: Double) {
    val colors = Kiiro.colors
    val isBest = best > 0 && reward == best
    val background by animateColorAsState(colors.marker.copy(alpha = if (isBest) 1f else 0f), tween(500), label = "reward")
    Box(Modifier.width(rewardWidth).height(rowHeight).background(background).padding(horizontal = 8.dp), contentAlignment = Alignment.CenterEnd) {
        Text(formatAmount(reward), style = Kiiro.type.figure(Kiiro.type.lg), color = if (isBest) colors.onMarker else colors.ink)
    }
}
