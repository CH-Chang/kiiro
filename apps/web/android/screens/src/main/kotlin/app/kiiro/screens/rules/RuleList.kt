package app.kiiro.screens.rules

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import app.kiiro.data.model.Cap
import app.kiiro.data.model.Card
import app.kiiro.data.model.Rule
import app.kiiro.data.model.toDomain
import app.kiiro.data.repository.Book
import app.kiiro.design.DividedColumn
import app.kiiro.design.Kiiro
import app.kiiro.design.Text
import app.kiiro.design.formatAmount
import app.kiiro.domain.isRequirementMet
import app.kiiro.domain.todayInTaipei

@Composable
fun RuleList(
    card: Card,
    rules: List<Rule>,
    book: Book,
    cap: @Composable (Cap, Rule) -> Unit,
    detail: @Composable (Rule, Boolean) -> Unit = { _, _ -> },
    action: @Composable (Rule) -> Unit = {},
) {
    val today = remember { todayInTaipei() }
    DividedColumn(rules) { rule ->
        val hasEnded = (rule.endDate ?: today) < today
        val met = rule.toDomain().isRequirementMet(card.statementDay, today)
        Row(Modifier.padding(vertical = 12.dp), Arrangement.spacedBy(12.dp)) {
            val color = if (hasEnded || !met) Kiiro.colors.muted else Color.Unspecified
            Row(Modifier.width(72.dp)) {
                Text(formatAmount(rule.rate), Modifier.alignByBaseline(), Kiiro.type.figure(Kiiro.type.x3l), color, maxLines = 1)
                Text("%", Modifier.alignByBaseline(), Kiiro.type.figure(Kiiro.type.base), color)
            }
            Column(Modifier.weight(1f), Arrangement.spacedBy(8.dp)) {
                Column {
                    Text(rule.name, weight = FontWeight.Medium)
                    Text((if (hasEnded) "已結束 · " else "") + describeRule(rule, book), style = Kiiro.type.sm, color = Kiiro.colors.muted)
                    detail(rule, met)
                }
                val limit = card.caps.find { it.id == rule.capId }
                if (limit != null) cap(limit, rule) else Text("沒有上限", style = Kiiro.type.sm, color = Kiiro.colors.muted)
            }
            action(rule)
        }
    }
}
