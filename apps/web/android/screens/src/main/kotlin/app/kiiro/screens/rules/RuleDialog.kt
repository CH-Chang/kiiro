package app.kiiro.screens.rules

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import app.kiiro.data.model.CardInput
import app.kiiro.data.model.Rule
import app.kiiro.data.repository.Book
import app.kiiro.design.Button
import app.kiiro.design.ButtonKind
import app.kiiro.design.CheckField
import app.kiiro.design.Corner
import app.kiiro.design.Divider
import app.kiiro.design.FormSheet
import app.kiiro.design.Icons
import app.kiiro.design.Kiiro
import app.kiiro.design.Motion
import app.kiiro.design.Option
import app.kiiro.design.RollingText
import app.kiiro.design.SelectInput
import app.kiiro.design.Text
import app.kiiro.design.TextInput
import app.kiiro.design.Typography
import app.kiiro.design.formatAmount
import app.kiiro.design.onPress
import app.kiiro.design.rise
import app.kiiro.domain.RewardUnit
import app.kiiro.screens.common.ShareBar
import app.kiiro.screens.login.sideMarked

val decimalKeyboard = KeyboardOptions(keyboardType = KeyboardType.Decimal)
val unitLabels = mapOf(RewardUnit.Cash to "現金", RewardUnit.Point to "點數", RewardUnit.Mile to "哩程")

@Composable
fun RuleDialog(
    card: CardInput,
    rule: Rule?,
    book: Book,
    busy: Boolean,
    error: String?,
    onClose: () -> Unit,
    onSave: (CardInput) -> Unit,
) {
    val draft = remember { RuleDraft(card, rule) }
    FormSheet(
        if (rule == null) "新增回饋規則" else "編輯回饋規則",
        "儲存",
        { onSave(draft.toCard()) },
        onClose,
        busy,
        draft.isValid,
        error,
    ) {
        TextInput("活動名稱", draft.rule.name, { name -> draft.update { it.copy(name = name) } }, maxLength = 100)
        TextInput("回饋率 %", draft.rate, { draft.rate = it }, maxLength = 12, keyboard = decimalKeyboard)
        UnitFields(draft)
        Sentence(draft, book)
        draft.active?.let { part ->
            key(part) {
                Column(Modifier.fillMaxWidth().rise(0).sideMarked(true).padding(start = 20.dp), Arrangement.spacedBy(16.dp)) {
                    RulePartEditor(part, draft, book)
                }
            }
        }
        MissingParts(draft, book)
        Samples(draft)
        if (rule != null) Button("刪除規則", { onSave(card.withRule(null, rule.id)) }, kind = ButtonKind.Danger, enabled = !busy)
    }
}

@Composable
private fun UnitFields(draft: RuleDraft) {
    val unit = draft.rule.unit
    SelectInput("回饋類型", unitLabels.map { Option(it.key, it.value) }, unit, draft::changeUnit)
    if (unit != RewardUnit.Cash) {
        TextInput(
            "每${unitNames[unit]}價值(元)",
            draft.unitValue,
            draft::changeUnitValue,
            hint = "20 元 1 哩,回饋率填 5".takeIf { unit == RewardUnit.Mile },
            maxLength = 12,
            keyboard = decimalKeyboard,
        )
    }
    if (draft.differingRules > 0) {
        CheckField("這張卡另外 ${draft.differingRules} 條${unitLabels[unit]}規則也改成這個價值", draft.sharesValue, { draft.sharesValue = it })
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun Sentence(draft: RuleDraft, book: Book) = Column {
    val parts = describeParts(draft.result, book)
    val cap = draft.cap
    val optional: @Composable (RulePart) -> Unit = { part ->
        if (part in parts || draft.active == part) Phrase(part, parts[part] ?: "請設定", part !in parts, draft)
    }
    Divider()
    FlowRow(
        Modifier.padding(vertical = 16.dp),
        horizontalArrangement = Arrangement.spacedBy(4.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp),
        itemVerticalAlignment = Alignment.CenterVertically,
    ) {
        optional(RulePart.Dates)
        optional(RulePart.Weekdays)
        optional(RulePart.Region)
        Words("在")
        Phrase(RulePart.Place, parts[RulePart.Place] ?: "所有通路", RulePart.Place !in parts, draft)
        Words("用")
        Phrase(RulePart.Tool, parts[RulePart.Tool] ?: "任何方式", RulePart.Tool !in parts, draft)
        Words("付款,")
        optional(RulePart.Minimum)
        optional(RulePart.Target)
        optional(RulePart.Requirement)
        Words("回饋 ${formatAmount(draft.result.rate)}% ${unitLabels[draft.rule.unit]}")
        val limit = when {
            cap == null -> "沒有上限"
            cap.limit > 0 -> describeCap(cap, draft.rule.unit)
            else -> "請填上限"
        }
        Phrase(RulePart.Cap, limit, cap == null, draft)
        Phrase(RulePart.Stack, draft.stackName, false, draft)
        optional(RulePart.Exclude)
        optional(RulePart.Plan)
    }
    Divider()
}

@Composable
private fun Words(text: String) = Text(text, style = Kiiro.type.lg)

@Composable
private fun Phrase(part: RulePart, text: String, isEmpty: Boolean, draft: RuleDraft) {
    val colors = Kiiro.colors
    val isOpen = draft.active == part
    val cover by animateFloatAsState(if (isOpen) 1f else 0f, tween(350, easing = Motion.Glide), label = "phrase")
    val foreground by animateColorAsState(if (isOpen) colors.onMarker else colors.ink, tween(200), label = "phrase")
    Text(
        text,
        Modifier
            .clip(Corner)
            .drawBehind {
                drawRect(colors.ink, alpha = 0.05f)
                val line = 3.dp.toPx()
                val height = line + (size.height - line) * cover
                drawRect(if (isEmpty && !isOpen) colors.line else colors.marker, Offset(0f, size.height - height), Size(size.width, height))
            }
            .onPress { draft.toggle(part) }
            .padding(horizontal = 6.dp, vertical = 6.dp),
        Kiiro.type.lg,
        foreground,
        if (isEmpty && !isOpen) null else Typography.Bold,
    )
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun MissingParts(draft: RuleDraft, book: Book) {
    val parts = describeParts(draft.result, book)
    val missing = RulePart.entries.filter { it.addLabel != null && it !in parts && it != draft.active }
    if (missing.isEmpty()) return
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Text("再加一個條件", style = Kiiro.type.xs, color = Kiiro.colors.muted)
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            for (part in missing) Button(checkNotNull(part.addLabel), { draft.active = part }, icon = Icons.icon_plus)
        }
    }
}

@Composable
private fun Samples(draft: RuleDraft) {
    val samples = draft.samples
    val highest = samples.maxOf { it.units }.coerceAtLeast(1.0)
    Column {
        Text("符合條件時會得到", Modifier.padding(bottom = 8.dp), Kiiro.type.sm, weight = Typography.Bold)
        Divider()
        for (sample in samples) {
            Row(Modifier.heightIn(min = 32.dp), Arrangement.spacedBy(12.dp), Alignment.CenterVertically) {
                Text("刷 ${formatAmount(sample.amount)}", Modifier.width(72.dp), Kiiro.type.figure(Kiiro.type.base))
                ShareBar(sample.units / highest, Modifier.weight(1f), height = 8.dp, grows = false)
                val value = if (draft.rule.unit == RewardUnit.Cash) "" else " ≈ ${formatAmount(sample.value)} 元"
                RollingText("${formatAmount(sample.units)} ${unitNames[draft.rule.unit]}$value", style = Kiiro.type.figure(Kiiro.type.base))
            }
        }
    }
}
