package app.kiiro.screens.cards

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kiiro.data.api.Loadable
import app.kiiro.data.model.Card
import app.kiiro.data.model.CardSecrets
import app.kiiro.data.model.Rule
import app.kiiro.data.model.SpendProgress
import app.kiiro.data.repository.Book
import app.kiiro.design.Button
import app.kiiro.design.CheckField
import app.kiiro.design.EmptyState
import app.kiiro.design.ErrorNote
import app.kiiro.design.FormSheet
import app.kiiro.design.IconButton
import app.kiiro.design.Icons
import app.kiiro.design.Kiiro
import app.kiiro.design.Panel
import app.kiiro.design.RollingText
import app.kiiro.design.Text
import app.kiiro.design.TextLink
import app.kiiro.design.Typography
import app.kiiro.design.formatAmount
import app.kiiro.design.rise
import app.kiiro.domain.CardKind
import app.kiiro.domain.todayInTaipei
import app.kiiro.screens.common.SegmentMeter
import app.kiiro.screens.common.rememberLinkOpener
import app.kiiro.screens.navigation.Navigator
import app.kiiro.screens.navigation.Route
import app.kiiro.screens.rules.PlanChoice
import app.kiiro.screens.rules.RuleList
import app.kiiro.screens.rules.describeCap
import app.kiiro.screens.rules.periodNames
import kotlinx.coroutines.flow.flowOf

val kindNames = mapOf(CardKind.Card to "卡片", CardKind.Account to "帳戶")

@Composable
fun MyCard(card: Card, secret: CardSecrets?, book: Book, navigator: Navigator, model: CardsViewModel, onEdit: () -> Unit) {
    val usage by remember(card) { if (card.caps.isEmpty()) flowOf(Loadable(emptyMap())) else model.capUsage(card) }
        .collectAsStateWithLifecycle(Loadable())
    val progress by remember(card) { if (card.rules.none { it.spendTarget != null }) flowOf(Loadable(emptyMap())) else model.targetProgress(card) }
        .collectAsStateWithLifecycle(Loadable())
    var removing by remember { mutableStateOf(false) }
    val rules = remember(card) { card.rules.filter { (it.endDate ?: "9999") >= todayInTaipei() } }
    Column(Modifier.rise(0), Arrangement.spacedBy(24.dp)) {
        MyCardHeader(card, secret, onEdit) { removing = true }
        PlanChoice(card, model)
        Panel("目前的回饋", action = { Button("設定回饋規則", { navigator.open(Route.Rules(card.id)) }) }) {
            ErrorNote(model.confirming.error ?: usage.error?.message)
            if (rules.isEmpty()) {
                EmptyState("還沒有進行中的回饋。")
                return@Panel
            }
            RuleList(
                card,
                rules,
                book,
                detail = { rule, met -> RuleProgress(card, rule, met, progress.data?.get(rule.id), model) },
                cap = { cap, rule ->
                    val used = usage.data?.get(cap.id) ?: 0.0
                    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                            Text(describeCap(cap, rule.unit), Modifier.weight(1f), Kiiro.type.sm, Kiiro.colors.muted)
                            val shown = if (usage.data == null) "–" else formatAmount(used)
                            RollingText("$shown / ${formatAmount(cap.limit)}", style = Kiiro.type.figure(Kiiro.type.sm))
                        }
                        SegmentMeter(used, cap.limit, warns = true)
                    }
                },
            )
        }
    }
    if (removing) {
        val action = remember { model.action() }
        FormSheet("移出我的卡片", "移出", { action.run<Unit>({ removing = false }) { model.remove(card) } }, { removing = false }, action.busy, error = action.error) {
            Text("之後記帳不會再出現「${card.name}」。已記錄的支出和回饋規則都會保留。")
        }
    }
}

@Composable
private fun MyCardHeader(card: Card, secret: CardSecrets?, onEdit: () -> Unit, onRemove: () -> Unit) = Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
    val details = listOfNotNull(
        card.bankName,
        "每月 ${card.statementDay} 日結帳".takeIf { card.isCard },
        secret?.expiry?.takeIf { it.isNotEmpty() }?.let { "到期 $it" },
    )
    Column {
        Text(card.name, style = Kiiro.type.x2l, weight = Typography.Bold)
        Text(details.joinToString(" · "), style = Kiiro.type.sm, color = Kiiro.colors.muted)
        if (card.note.isNotEmpty()) Text(card.note, Modifier.padding(top = 4.dp), Kiiro.type.sm)
    }
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        Button("編輯${kindNames[card.kind]}", onEdit, icon = Icons.icon_pencil)
        IconButton(Icons.icon_trash_2, "移出我的卡片", onRemove, iconSize = 17.dp)
    }
}

@Composable
private fun RuleProgress(card: Card, rule: Rule, met: Boolean, progress: SpendProgress?, model: CardsViewModel) {
    val openLink = rememberLinkOpener()
    rule.requirement?.let { requirement ->
        Row(horizontalArrangement = Arrangement.spacedBy(16.dp), verticalAlignment = Alignment.CenterVertically) {
            CheckField("${periodNames[requirement.period]}條件已達成", met, { model.confirm(card, rule, it) }, enabled = !model.confirming.busy)
            requirement.url?.let { url -> TextLink("前往登錄", { openLink(url) }) }
        }
    }
    val target = rule.spendTarget ?: return
    progress ?: return
    val goals = listOf(Triple("元", target.amount, progress.amount), Triple("筆", (target.count ?: 0).toDouble(), progress.count.toDouble()))
        .filter { (_, goal) -> goal > 0 }
    val left = goals.filter { (_, goal, done) -> done < goal }.joinToString("、") { (unit, goal, done) -> "${formatAmount(goal - done)} $unit" }
    Column(Modifier.padding(top = 8.dp), Arrangement.spacedBy(6.dp)) {
        Text("${periodNames[target.period]}累積 ${if (left.isEmpty()) "已達標" else "還差 $left"}", style = Kiiro.type.sm)
        for ((unit, goal, done) in goals) {
            Row(horizontalArrangement = Arrangement.spacedBy(12.dp), verticalAlignment = Alignment.CenterVertically) {
                SegmentMeter(done, goal, Modifier.weight(1f))
                Text("${formatAmount(done)} / ${formatAmount(goal)} $unit", style = Kiiro.type.figure(Kiiro.type.sm))
            }
        }
    }
}
