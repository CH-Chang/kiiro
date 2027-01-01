package app.kiiro.screens.ledgers

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import app.kiiro.data.model.Card
import app.kiiro.data.model.Ledger
import app.kiiro.data.model.LedgerInput
import app.kiiro.design.Button
import app.kiiro.design.CheckField
import app.kiiro.design.Corner
import app.kiiro.design.DividedColumn
import app.kiiro.design.Divider
import app.kiiro.design.Expandable
import app.kiiro.design.FormSheet
import app.kiiro.design.Icon
import app.kiiro.design.Icons
import app.kiiro.design.Kiiro
import app.kiiro.design.Labelled
import app.kiiro.design.SwitchField
import app.kiiro.design.Text
import app.kiiro.design.TextInput
import app.kiiro.design.formatAmount
import app.kiiro.design.onPress

@Composable
fun JoinDialog(model: LedgersViewModel, onClose: () -> Unit) {
    val context = LocalContext.current
    var code by remember { mutableStateOf("") }
    val joining = remember { model.action() }
    val scanning = remember { model.action() }
    val join = { joining.run<Unit>({ onClose() }) { model.join(code) } }
    FormSheet("加入共用帳本", "加入", join, onClose, joining.busy, code.isNotBlank(), scanning.error ?: joining.error) {
        Button(
            "掃描 QR Code",
            {
                scanning.run({ scanned: String? ->
                    if (scanned != null) {
                        code = scanned
                        join()
                    }
                }) { scanQrCode(context)?.let { readInvite(it, model.server) } }
            },
            Modifier.fillMaxWidth(),
            enabled = !joining.busy,
            busy = scanning.busy,
            icon = Icons.icon_scan_qr_code,
        )
        TextInput(
            "邀請碼",
            code,
            {
                code = it
                scanning.reset()
            },
            maxLength = 32,
            keyboard = KeyboardOptions(KeyboardCapitalization.Characters, autoCorrectEnabled = false),
        )
    }
}

@Composable
fun LedgerDialog(ledger: Ledger?, cards: List<Card>, model: LedgersViewModel, onClose: () -> Unit) {
    var name by remember { mutableStateOf(ledger?.name.orEmpty()) }
    var shared by remember { mutableStateOf(ledger?.shared ?: false) }
    var statementDay by remember { mutableStateOf(ledger?.statementDay?.toString().orEmpty()) }
    var ignoreRewards by remember { mutableStateOf(ledger?.ignoreRewards ?: false) }
    var ignoredRules by remember { mutableStateOf(ledger?.ignoredRules.orEmpty()) }
    val saving = remember { model.action() }
    val day = statementDay.toIntOrNull()
    val shown = remember { cards.filter { card -> card.owned || ledger?.ignoredRules.orEmpty().any { it.startsWith("${card.id}:") } } }
    FormSheet(
        if (ledger == null) "新增帳本" else "編輯帳本",
        "儲存",
        { saving.run<Unit>({ onClose() }) { model.save(ledger, LedgerInput(name, shared, day, ignoreRewards, ignoredRules)) } },
        onClose,
        saving.busy,
        name.isNotBlank() && (day == null || day in 1..31),
        saving.error,
    ) {
        TextInput("帳本名稱", name, { name = it }, maxLength = 100)
        TextInput(
            "每月結算日",
            statementDay,
            { statementDay = it.filter(Char::isDigit) },
            hint = "留空則以月底結算",
            maxLength = 2,
            keyboard = KeyboardOptions(keyboardType = KeyboardType.Number),
        )
        SwitchField("忽略回饋", ignoreRewards, { ignoreRewards = it }, hint = "月曆與報表不扣除回饋,卡片額度照算")
        if (!ignoreRewards && shown.isNotEmpty()) IgnoredRules(shown, ignoredRules) { ignoredRules = it }
        if (model.canShare && ledger?.personal != true) CheckField("和其他人共用", shared, { shared = it })
    }
}

@Composable
private fun IgnoredRules(cards: List<Card>, ignored: List<String>, onChange: (List<String>) -> Unit) = Labelled("指定忽略的卡片與規則") {
    var openId by remember { mutableStateOf<String?>(null) }
    val toggle = { key: String -> if (key in ignored) ignored - key else ignored + key }
    DividedColumn(cards, Modifier.border(1.dp, Kiiro.colors.line, Corner).padding(horizontal = 12.dp)) { card ->
        val wholeKey = "${card.id}:*"
        val ignoresAll = wholeKey in ignored
        val isOpen = openId == card.id
        Column {
            Row(verticalAlignment = Alignment.CenterVertically) {
                CheckField(card.label, ignoresAll, {
                    val others = ignored.filterNot { it.startsWith("${card.id}:") }
                    onChange(if (ignoresAll) others else others + wholeKey)
                }, Modifier.weight(1f))
                if (card.rules.isNotEmpty()) {
                    val count = card.rules.count { "${card.id}:${it.id}" in ignored }
                    val summary = when {
                        ignoresAll -> "整張卡"
                        count > 0 -> "$count/${card.rules.size} 條"
                        else -> "選擇規則"
                    }
                    Row(
                        Modifier.heightIn(min = 44.dp).onPress { openId = card.id.takeIf { !isOpen } },
                        horizontalArrangement = Arrangement.spacedBy(4.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text(summary, style = Kiiro.type.xs, color = Kiiro.colors.muted)
                        val rotation by animateFloatAsState(if (isOpen) 90f else 0f, tween(300), label = "rules")
                        Icon(Icons.icon_chevron_right, Modifier.graphicsLayer { rotationZ = rotation }, 14.dp)
                    }
                }
            }
            Expandable(isOpen) {
                Divider()
                Column(Modifier.padding(start = 24.dp, top = 4.dp, bottom = 8.dp)) {
                    for (rule in card.rules) {
                        val key = "${card.id}:${rule.id}"
                        CheckField("${rule.name} (${formatAmount(rule.rate)}%)", ignoresAll || key in ignored, { if (!ignoresAll) onChange(toggle(key)) })
                    }
                }
            }
        }
    }
}
