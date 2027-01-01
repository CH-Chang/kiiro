package app.kiiro.screens.rules

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kiiro.data.model.Card
import app.kiiro.data.model.CardInput
import app.kiiro.data.model.Rule
import app.kiiro.data.model.toDomain
import app.kiiro.data.repository.Book
import app.kiiro.design.Button
import app.kiiro.design.ButtonKind
import app.kiiro.design.DateInput
import app.kiiro.design.EmptyState
import app.kiiro.design.FormSheet
import app.kiiro.design.IconButton
import app.kiiro.design.Icons
import app.kiiro.design.Kiiro
import app.kiiro.design.Panel
import app.kiiro.design.SwitchField
import app.kiiro.design.Text
import app.kiiro.design.Typography
import app.kiiro.design.rise
import app.kiiro.domain.isRuleActive
import app.kiiro.domain.todayInTaipei
import app.kiiro.screens.cards.CardsViewModel
import app.kiiro.screens.cards.MyCardDialog
import app.kiiro.screens.cards.currentStatementStart
import app.kiiro.screens.cards.kindNames
import app.kiiro.screens.login.sideMarked

private sealed interface RuleDialogState {
    data object Edit : RuleDialogState
    data object Join : RuleDialogState
    data object Delete : RuleDialogState
    data class EditRule(val rule: Rule?) : RuleDialogState
    data class Recalculate(val from: String?, val message: String) : RuleDialogState
}

private data class RecalculationPrompt(val from: String?)

private const val RECALCULATE = "用目前的規則,重算這張卡從這天起的所有支出。預設是本期帳單的第一天。"
private const val RULES_CHANGED = "規則已更新,是否立即重算這張卡從這天起已記錄的支出?"

private fun changesRewards(before: Card, after: Card) =
    after.owned && (before.rules != after.rules || before.caps != after.caps || before.planPolicy != after.planPolicy)

@Composable
fun CardRules(card: Card, book: Book, model: CardsViewModel) {
    var dialog by remember { mutableStateOf<RuleDialogState?>(null) }
    val secrets by model.cardSecrets.collectAsStateWithLifecycle()
    var prompt by remember { mutableStateOf<RecalculationPrompt?>(null) }
    val saving = remember { model.action() }
    val close = { dialog = null }
    val save = { input: CardInput ->
        saving.run({ saved: Card ->
            close()
            if (changesRewards(card, saved)) {
                prompt = RecalculationPrompt(listOfNotNull(prompt?.from, earliestChangedStart(card, saved)).minOrNull())
            }
        }) { model.saveRules(card, input) }
    }
    Column(Modifier.rise(0), Arrangement.spacedBy(24.dp)) {
        Header(card) { dialog = it }
        PlanChoice(card, model)
        prompt?.let { current ->
            RecalculationNotice({ prompt = null }) {
                dialog = RuleDialogState.Recalculate(current.from, RULES_CHANGED)
                prompt = null
            }
        }
        RulesPanel(card, book, model) { dialog = it }
    }
    when (val current = dialog) {
        is RuleDialogState.Edit -> CardFormDialog(card, card.toInput(), model, close) { close() }
        is RuleDialogState.Join -> secrets?.let { MyCardDialog(card, it[card.id], model, close, close) }
        is RuleDialogState.EditRule -> RuleDialog(card.toInput(), current.rule, book, saving.busy, saving.error, close, save)
        is RuleDialogState.Recalculate -> RecalculateDialog(card, current, model, close)
        is RuleDialogState.Delete -> DeleteDialog(card, model, close)
        null -> Unit
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun Header(card: Card, onOpen: (RuleDialogState) -> Unit) = Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
    Column {
        Text(card.name, style = Kiiro.type.x2l, weight = Typography.Bold)
        Text("${card.bankName} · ${if (card.owned) "已加入我的卡片" else "還沒加入我的卡片"}", style = Kiiro.type.sm, color = Kiiro.colors.muted)
    }
    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        if (!card.owned && card.rules.isNotEmpty()) Button("加入我的卡片", { onOpen(RuleDialogState.Join) }, kind = ButtonKind.Primary)
        Button("編輯${kindNames[card.kind]}", { onOpen(RuleDialogState.Edit) }, icon = Icons.icon_pencil)
        IconButton(Icons.icon_trash_2, "刪除${kindNames[card.kind]}與規則", { onOpen(RuleDialogState.Delete) }, iconSize = 17.dp)
    }
}

@Composable
private fun RecalculationNotice(onSkip: () -> Unit, onRecalculate: () -> Unit) = Column(
    Modifier.fillMaxWidth().background(Kiiro.colors.sunken).sideMarked(true).padding(start = 20.dp, top = 12.dp, end = 16.dp, bottom = 12.dp),
    Arrangement.spacedBy(8.dp),
) {
    Text("規則已更新,要重新計算已記錄的支出嗎?", style = Kiiro.type.sm)
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        Button("略過", onSkip, kind = ButtonKind.Quiet)
        Button("重新計算", onRecalculate, kind = ButtonKind.Primary)
    }
}

@Composable
private fun RulesPanel(card: Card, book: Book, model: CardsViewModel, onOpen: (RuleDialogState) -> Unit) {
    val preferences by model.preferences.collectAsStateWithLifecycle()
    val onlyActive = preferences?.activeRulesOnly == true
    val active = remember(card) { card.rules.filter { card.rewards.isRuleActive(it.toDomain(), todayInTaipei()) } }
    val hidden = card.rules.size - active.size
    Panel(
        if (card.rules.isEmpty()) "回饋規則" else "${card.rules.size} 條回饋規則",
        action = {
            Row {
                if (card.owned) Button("重新計算", { onOpen(RuleDialogState.Recalculate(null, RECALCULATE)) }, kind = ButtonKind.Quiet)
                Button("新增規則", { onOpen(RuleDialogState.EditRule(null)) }, icon = Icons.icon_plus)
            }
        },
    ) {
        if (card.rules.isEmpty()) {
            EmptyState("依官方公告設定回饋,例如「${if (card.isCard) "LINE Pay 3%" else "iPASS MONEY 2%"},每月上限 200 元」。")
            return@Panel
        }
        if (hidden > 0) {
            SwitchField(
                "只看目前生效",
                onlyActive,
                model::showOnlyActive,
                hint = "${if (onlyActive) "已隱藏" else "有"} $hidden 條未生效:不在活動期間、條件未達成或屬於其他方案",
            )
        }
        RuleList(
            card,
            if (onlyActive) active else card.rules,
            book,
            cap = { cap, rule -> Text(describeCap(cap, rule.unit), style = Kiiro.type.sm, color = Kiiro.colors.muted) },
            action = { IconButton(Icons.icon_pencil, "編輯 ${it.name}", { onOpen(RuleDialogState.EditRule(it)) }, iconSize = 15.dp) },
        )
    }
}

@Composable
private fun RecalculateDialog(card: Card, state: RuleDialogState.Recalculate, model: CardsViewModel, onClose: () -> Unit) {
    var from by remember { mutableStateOf(state.from ?: card.currentStatementStart()) }
    val action = remember { model.action() }
    FormSheet("重新計算回饋", "重新計算", { action.run<Unit>({ onClose() }) { model.recalculate(card, from) } }, onClose, action.busy, error = action.error) {
        Text(state.message)
        DateInput("從哪天開始", from, { date -> date?.let { from = it } })
    }
}

@Composable
private fun DeleteDialog(card: Card, model: CardsViewModel, onClose: () -> Unit) {
    val action = remember { model.action() }
    FormSheet(
        "刪除${kindNames[card.kind]}與規則",
        "刪除",
        { action.run<Unit>({ onClose() }) { model.delete(card) } },
        onClose,
        action.busy,
        error = action.error,
        danger = true,
    ) {
        Text("${if (card.owned) "也會從我的卡片移除。" else ""}已記錄的支出與回饋會保留。")
    }
}
