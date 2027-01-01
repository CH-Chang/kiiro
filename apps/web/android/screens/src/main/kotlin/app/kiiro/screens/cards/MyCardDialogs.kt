package app.kiiro.screens.cards

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import app.kiiro.data.model.Card
import app.kiiro.data.model.CardSecrets
import app.kiiro.design.Button
import app.kiiro.design.Corner
import app.kiiro.design.EmptyState
import app.kiiro.design.FormSheet
import app.kiiro.design.Kiiro
import app.kiiro.design.Sheet
import app.kiiro.design.Text
import app.kiiro.design.TextInput
import app.kiiro.design.onPress
import app.kiiro.screens.common.CardFace
import app.kiiro.screens.navigation.Navigator
import app.kiiro.screens.navigation.Route
import app.kiiro.screens.record.CardGrid

private val expiryPattern = Regex("""(0[1-9]|1[0-2])/\d{2}""")
private val numeric = KeyboardOptions(keyboardType = KeyboardType.Number)

private fun formatExpiry(value: String): String {
    val digits = value.filter(Char::isDigit).take(4)
    return if (digits.length > 2) "${digits.take(2)}/${digits.drop(2)}" else digits
}

@Composable
fun MyCardDialog(card: Card, saved: CardSecrets?, model: CardsViewModel, onClose: () -> Unit, onSaved: () -> Unit) {
    var statementDay by remember { mutableStateOf(card.statementDay.toString()) }
    var postingDays by remember { mutableStateOf((card.postingDays ?: 0).toString()) }
    var note by remember { mutableStateOf(card.note) }
    var secret by remember { mutableStateOf(saved ?: CardSecrets("", "")) }
    val saving = remember { model.action() }
    val day = statementDay.toIntOrNull()
    val days = postingDays.toIntOrNull()
    val isValid = day != null && day in 1..31 && days != null && days in 0..60 && secret.lastFour.length in listOf(0, 4) &&
        (secret.expiry.isEmpty() || expiryPattern.matches(secret.expiry))
    FormSheet(
        if (card.owned) "編輯我的${kindNames[card.kind]}" else "加入我的卡片",
        if (card.owned) "儲存" else "加入",
        { saving.run<Unit>({ onSaved() }) { model.saveMine(card, checkNotNull(day), checkNotNull(days), note, secret) } },
        onClose,
        saving.busy,
        isValid,
        saving.error,
    ) {
        Text(card.label, weight = FontWeight.Medium)
        if (card.isCard) {
            TextInput("每月結帳日", statementDay, { statementDay = it.filter(Char::isDigit) }, maxLength = 2, keyboard = numeric)
            TextInput("刷卡後通常幾天入帳", postingDays, { postingDays = it.filter(Char::isDigit) }, maxLength = 2, keyboard = numeric)
        }
        TextInput("備註", note, { note = it }, maxLength = 200)
        if (card.isCard) {
            Text("帳單依入帳日計算。記帳時可以填實際入帳日,沒填就用這個天數預估。", style = Kiiro.type.xs, color = Kiiro.colors.muted)
            SecretFields(secret) { secret = it }
        }
    }
}

@Composable
private fun SecretFields(secret: CardSecrets, onChange: (CardSecrets) -> Unit) =
    Column(Modifier.background(Kiiro.colors.sunken, Corner).padding(16.dp), Arrangement.spacedBy(12.dp)) {
        Row(horizontalArrangement = Arrangement.spacedBy(16.dp)) {
            TextInput(
                "卡號末四碼",
                secret.lastFour,
                { onChange(secret.copy(lastFour = it.filter(Char::isDigit))) },
                Modifier.weight(1f),
                maxLength = 4,
                keyboard = numeric,
            )
            TextInput(
                "到期月/年",
                secret.expiry,
                { onChange(secret.copy(expiry = formatExpiry(it))) },
                Modifier.weight(1f),
                placeholder = "MM/YY",
                keyboard = numeric,
            )
        }
        Text("加密後只存在這台裝置,用來提醒你換卡。請勿輸入完整卡號或安全碼。", style = Kiiro.type.sm, color = Kiiro.colors.muted)
    }

@Composable
fun AddMyCardDialog(
    cards: List<Card>,
    secrets: Map<String, CardSecrets>,
    model: CardsViewModel,
    navigator: Navigator,
    onClose: () -> Unit,
    onAdded: (String) -> Unit,
) {
    var picked by remember { mutableStateOf<Card?>(null) }
    picked?.let { card ->
        MyCardDialog(card, secrets[card.id], model, onClose) { onAdded(card.id) }
        return
    }
    val available = cards.filter { !it.owned && it.rules.isNotEmpty() }
    Sheet("加入我的卡片", onClose) {
        if (available.isEmpty()) EmptyState("沒有可以加入的卡片。請先設定卡片的回饋規則。")
        CardGrid(available) { card ->
            Column(Modifier.onPress { picked = card }) {
                CardFace(card.bankName, card.name, card.imageUrl, card.catalogId)
                Text(card.name, Modifier.padding(top = 8.dp), Kiiro.type.sm, weight = FontWeight.Medium, maxLines = 2)
                Text("${card.bankName} · ${card.rules.size} 條規則", style = Kiiro.type.sm, color = Kiiro.colors.muted)
            }
        }
        Button("前往回饋規則", {
            onClose()
            navigator.open(Route.Rules())
        })
    }
}
