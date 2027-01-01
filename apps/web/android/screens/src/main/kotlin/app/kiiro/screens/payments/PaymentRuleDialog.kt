package app.kiiro.screens.payments

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kiiro.data.KiiroException
import app.kiiro.data.payments.DetectedPayment
import app.kiiro.data.payments.InstalledApp
import app.kiiro.data.payments.MatchStatus
import app.kiiro.data.payments.PaymentMatch
import app.kiiro.data.payments.PaymentRule
import app.kiiro.design.Button
import app.kiiro.design.ButtonKind
import app.kiiro.design.DividedColumn
import app.kiiro.design.ErrorNote
import app.kiiro.design.FormSheet
import app.kiiro.design.Kiiro
import app.kiiro.design.Option
import app.kiiro.design.SelectInput
import app.kiiro.design.Text
import app.kiiro.design.TextControl
import app.kiiro.design.TextInput
import app.kiiro.design.TextLink
import app.kiiro.design.formatAmount
import app.kiiro.design.onPress
import kotlin.time.Clock
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

private const val EXAMPLE = "付款完成\n商店:街角超商\n金額:NT$185"
private const val PATTERN_LENGTH = 500

private val plainKeyboard = KeyboardOptions(KeyboardCapitalization.None, autoCorrectEnabled = false)

private data class Outcome(val match: PaymentMatch? = null, val error: String? = null)

private fun appOptions(installed: List<InstalledApp>, selected: String) = buildList {
    if (selected.isNotEmpty() && installed.none { it.packageName == selected }) add(Option(selected, "尚未安裝"))
    installed.forEach { add(Option(it.packageName, it.name)) }
}

@Composable
fun PaymentRuleDialog(rule: PaymentRule, isNew: Boolean, model: PaymentNotificationsViewModel, onClose: () -> Unit) {
    var draft by remember { mutableStateOf(rule) }
    val book by model.book.collectAsStateWithLifecycle()
    val installed by produceState(emptyList<InstalledApp>()) { value = model.apps() }
    val isComplete = draft.name.isNotBlank() && draft.includePattern.isNotEmpty() && draft.amountPattern.isNotEmpty()
    FormSheet(
        if (isNew) "新增通知規則" else "編輯通知規則",
        "儲存",
        { model.save(draft, onClose) },
        onClose,
        model.saving.busy,
        isComplete,
        model.saving.error,
    ) {
        TextInput("名稱", draft.name, { draft = draft.copy(name = it) }, maxLength = 50)
        SelectInput(
            "監聽的 App",
            appOptions(installed, draft.packageName),
            draft.packageName.ifEmpty { null },
            { draft = draft.copy(packageName = it) },
            Modifier.fillMaxWidth(),
        )
        SelectInput(
            "付款方式",
            book?.tools.orEmpty().map { Option(it.id, it.name) },
            draft.paymentToolId,
            { draft = draft.copy(paymentToolId = it) },
            Modifier.fillMaxWidth(),
        )
        PatternInput("條件正則", "符合才處理", draft.includePattern) { draft = draft.copy(includePattern = it) }
        PatternInput("排除正則", "符合就略過,可留空", draft.excludePattern) { draft = draft.copy(excludePattern = it) }
        PatternInput("金額正則", """用括號圈出金額,例如 NT\$([\d,]+)""", draft.amountPattern) { draft = draft.copy(amountPattern = it) }
        PatternInput("項目正則", "用括號圈出店家或品項,可留空", draft.itemPattern) { draft = draft.copy(itemPattern = it) }
        PatternTest(draft, model)
        if (!isNew) Button("刪除規則", { model.delete(rule, onClose) }, kind = ButtonKind.Danger, enabled = !model.saving.busy)
    }
}

@Composable
private fun PatternInput(label: String, hint: String, value: String, onChange: (String) -> Unit) =
    TextInput(
        label,
        value,
        onChange,
        hint = hint,
        maxLength = PATTERN_LENGTH,
        keyboard = plainKeyboard,
        style = Kiiro.type.xs.copy(fontFamily = FontFamily.Monospace),
    )

@Composable
private fun PatternTest(draft: PaymentRule, model: PaymentNotificationsViewModel) {
    var text by remember { mutableStateOf("") }
    val received = remember(draft.packageName) { model.samples(draft.packageName) }
    val outcome by produceState<Outcome?>(null, draft, text) {
        value = if (text.isEmpty() || draft.includePattern.isEmpty() || draft.amountPattern.isEmpty()) {
            null
        } else {
            withContext(Dispatchers.Default) { test(draft, text) }
        }
    }
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Row(Modifier.fillMaxWidth(), Arrangement.SpaceBetween, Alignment.CenterVertically) {
            Text("測試通知內容", style = Kiiro.type.sm, weight = FontWeight.Medium)
            TextLink("填入範例", { text = EXAMPLE })
        }
        TextControl(text, { text = it }, label = "測試通知內容", placeholder = "貼上通知內容,馬上看解析結果", singleLine = false)
        DividedColumn(received) { sample ->
            Text(
                sample.text,
                Modifier.fillMaxWidth().heightIn(min = 44.dp).onPress { text = sample.text }.padding(vertical = 8.dp),
                Kiiro.type.xs,
                maxLines = 2,
            )
        }
        outcome?.match?.let { MatchResult(it, text, draft.paymentToolId, model) }
        ErrorNote(outcome?.error)
    }
}

private fun test(rule: PaymentRule, text: String) = try {
    Outcome(match = rule.find(text))
} catch (error: KiiroException) {
    Outcome(error = error.message)
}

@Composable
private fun MatchResult(match: PaymentMatch, text: String, paymentToolId: String, model: PaymentNotificationsViewModel) {
    val book by model.book.collectAsStateWithLifecycle()
    val lastFours by model.lastFours.collectAsStateWithLifecycle()
    val reason = when (match.status) {
        MatchStatus.Matched -> null
        MatchStatus.NotIncluded -> "沒有符合條件正則"
        MatchStatus.Excluded -> "符合排除正則"
        MatchStatus.NoAmount -> "找不到金額"
    }
    if (reason != null) {
        Marked(Kiiro.colors.line) { Text("不會詢問:$reason", style = Kiiro.type.sm) }
        return
    }
    val payment = DetectedPayment(match.amount, match.item, text, paymentToolId, Clock.System.now().toEpochMilliseconds())
    val record = payment.toRecord(book?.channels.orEmpty(), lastFours)
    Marked(Kiiro.colors.marker) {
        Text("會詢問要不要記錄", style = Kiiro.type.sm, weight = FontWeight.Medium)
        MatchRow("金額", "$" + formatAmount(match.amount))
        MatchRow("項目", match.item)
        MatchRow("通路", book?.channels?.find { it.id == record.channelId }?.name)
        MatchRow("卡片", book?.ownedCards?.find { it.id == record.cardId }?.name)
    }
}

@Composable
private fun MatchRow(label: String, value: String?) = Row {
    Text(label, Modifier.width(48.dp), Kiiro.type.sm, Kiiro.colors.muted)
    if (value.isNullOrEmpty()) Text("沒有抓到", Modifier.weight(1f), Kiiro.type.sm, Kiiro.colors.muted)
    else Text(value, Modifier.weight(1f), Kiiro.type.sm)
}
