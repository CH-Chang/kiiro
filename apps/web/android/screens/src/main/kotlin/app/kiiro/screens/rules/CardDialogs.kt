package app.kiiro.screens.rules

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts.PickVisualMedia
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import app.kiiro.data.model.Card
import app.kiiro.data.model.CardInput
import app.kiiro.data.repository.CatalogCard
import app.kiiro.design.Button
import app.kiiro.design.Corner
import app.kiiro.design.FormSheet
import app.kiiro.design.Icon
import app.kiiro.design.Icons
import app.kiiro.design.Kiiro
import app.kiiro.design.Labelled
import app.kiiro.design.Option
import app.kiiro.design.SelectInput
import app.kiiro.design.Sheet
import app.kiiro.design.Text
import app.kiiro.design.TextInput
import app.kiiro.design.formatExact
import app.kiiro.design.onPress
import app.kiiro.domain.CardKind
import app.kiiro.domain.PlanPolicy
import app.kiiro.domain.Rounding
import app.kiiro.screens.cards.CardsViewModel
import app.kiiro.screens.cards.kindNames
import app.kiiro.screens.cards.readCardImage
import app.kiiro.screens.common.BankLogo
import app.kiiro.screens.common.CARD_RATIO
import app.kiiro.screens.common.CardFace
import app.kiiro.screens.common.LocalCatalog
import app.kiiro.screens.record.CardGrid

private const val PAGE_SIZE = 24

private val blankCard = CardInput(
    kind = CardKind.Card,
    owned = false,
    catalogId = null,
    bankCode = "",
    bankName = "",
    name = "",
    imageUrl = null,
    note = "",
    overseasFeeRate = 1.5,
    statementDay = 10,
    postingDays = 0,
    rounding = Rounding.Round,
    planPolicy = PlanPolicy.Daily,
    planSwitches = emptyList(),
    rules = emptyList(),
    caps = emptyList(),
)

private val blankAccount = blankCard.copy(kind = CardKind.Account, statementDay = 31, overseasFeeRate = 0.0)

private val roundings = listOf(
    Option(Rounding.Round, "每筆四捨五入"),
    Option(Rounding.Floor, "每筆無條件捨去"),
    Option(Rounding.RoundStatement, "整期加總後四捨五入"),
    Option(Rounding.FloorStatement, "整期加總後無條件捨去"),
)

@Composable
fun AddCardDialog(kind: CardKind, cards: List<Card>, model: CardsViewModel, onClose: () -> Unit, onOpen: (String) -> Unit) {
    var draft by remember { mutableStateOf(blankAccount.takeIf { kind == CardKind.Account }) }
    val catalog = LocalCatalog.current
    draft?.let { initial ->
        CardFormDialog(null, initial, model, onClose) { onOpen(it.id) }
        return
    }
    Sheet("新增卡片", onClose) {
        CatalogPicker({ draft = blankCard }) { picked ->
            val existing = cards.find { it.catalogId == picked.id }
            if (existing != null) {
                onOpen(existing.id)
            } else {
                draft = blankCard.copy(
                    catalogId = picked.id,
                    bankCode = picked.bankCode,
                    bankName = catalog.bankName(picked.bankCode),
                    name = picked.name,
                    imageUrl = picked.imageUrl,
                )
            }
        }
    }
}

@Composable
private fun CatalogPicker(onCustom: () -> Unit, onPick: (CatalogCard) -> Unit) {
    val catalog = LocalCatalog.current
    var search by remember { mutableStateOf("") }
    var bankCode by remember { mutableStateOf("") }
    var limit by remember(search, bankCode) { mutableIntStateOf(PAGE_SIZE) }
    val matches = remember(catalog, search, bankCode) {
        val keyword = search.trim().lowercase()
        catalog.cards.filter {
            !it.discontinued && (bankCode.isEmpty() || it.bankCode == bankCode) &&
                keyword in "${catalog.bankName(it.bankCode)} ${it.name}".lowercase()
        }
    }
    TextInput("搜尋卡片或銀行", search, { search = it })
    SelectInput("銀行", listOf(Option("", "全部銀行")) + catalog.banks.map { Option(it.code, it.name) { BankLogo(it.code) } }, bankCode, { bankCode = it })
    Row(Modifier.fillMaxWidth(), Arrangement.SpaceBetween, Alignment.CenterVertically) {
        Text("${matches.size} 張卡片", style = Kiiro.type.sm, color = Kiiro.colors.muted)
        Button("找不到?自行輸入", onCustom)
    }
    CardGrid(matches.take(limit)) { card ->
        val bankName = catalog.bankName(card.bankCode)
        Column(Modifier.onPress { onPick(card) }) {
            CardFace(bankName, card.name, card.imageUrl, card.id)
            Text(card.name, Modifier.padding(top = 8.dp, bottom = 4.dp), Kiiro.type.sm, weight = FontWeight.Medium, maxLines = 2)
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                BankLogo(card.bankCode, size = 16.dp)
                Text(bankName, style = Kiiro.type.sm, color = Kiiro.colors.muted, maxLines = 1)
            }
        }
    }
    if (matches.size > limit) Button("顯示更多", { limit += PAGE_SIZE }, Modifier.fillMaxWidth())
}

@Composable
fun CardFormDialog(card: Card?, initial: CardInput, model: CardsViewModel, onClose: () -> Unit, onSaved: (Card) -> Unit) {
    var form by remember { mutableStateOf(initial) }
    var fee by remember { mutableStateOf(formatExact(initial.overseasFeeRate)) }
    val saving = remember { model.action() }
    val reading = remember { model.action() }
    val resolver = LocalContext.current.contentResolver
    val picker = rememberLauncherForActivityResult(PickVisualMedia()) { uri ->
        if (uri != null) reading.run({ image: String -> form = form.copy(imageUrl = image) }) { readCardImage(resolver, uri) }
    }
    val isAccount = form.kind == CardKind.Account
    val feeRate = fee.toDoubleOrNull()
    val isValid = form.bankName.isNotBlank() && form.name.isNotBlank() && feeRate != null && feeRate in 0.0..20.0
    FormSheet(
        "${if (card == null) "新增" else "編輯"}${kindNames[form.kind]}",
        "儲存",
        { saving.run(onSaved) { model.saveDetails(card, form.copy(overseasFeeRate = checkNotNull(feeRate))) } },
        onClose,
        saving.busy,
        isValid && !reading.busy,
        saving.error ?: reading.error,
    ) {
        TextInput(
            if (isAccount) "支付業者或銀行" else "銀行",
            form.bankName,
            { form = form.copy(bankName = it) },
            placeholder = if (isAccount) "例如 iPASS MONEY" else "",
            maxLength = 50,
        )
        TextInput(
            if (isAccount) "帳戶名稱" else "卡片名稱",
            form.name,
            { form = form.copy(name = it) },
            placeholder = if (isAccount) "例如 連結台新帳戶" else "",
            maxLength = 100,
        )
        SelectInput("回饋尾數", roundings, form.rounding, { form = form.copy(rounding = it) })
        TextInput("海外手續費 %", fee, { fee = it }, maxLength = 12, keyboard = KeyboardOptions(keyboardType = KeyboardType.Decimal))
        Labelled(if (isAccount) "圖片" else "卡面圖片") {
            ImageDrop(form, reading.busy) { picker.launch(PickVisualMediaRequest(PickVisualMedia.ImageOnly)) }
        }
    }
}

@Composable
private fun ImageDrop(form: CardInput, busy: Boolean, onPick: () -> Unit) {
    val colors = Kiiro.colors
    Row(
        Modifier
            .fillMaxWidth()
            .alpha(if (busy) 0.5f else 1f)
            .dashed(colors.line)
            .onPress(!busy, action = onPick)
            .padding(12.dp),
        horizontalArrangement = Arrangement.spacedBy(12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (form.imageUrl == null) {
            Box(Modifier.width(80.dp).aspectRatio(CARD_RATIO).background(colors.sunken, Corner), contentAlignment = Alignment.Center) {
                Icon(Icons.icon_image_plus, size = 18.dp, color = colors.muted)
            }
        } else {
            CardFace(form.bankName, form.name, form.imageUrl, form.catalogId, Modifier.width(80.dp), thumbnail = true)
        }
        Text(if (form.imageUrl == null) "選擇圖片" else "更換圖片", style = Kiiro.type.sm, weight = FontWeight.Medium)
    }
}

private fun Modifier.dashed(color: Color) = drawBehind {
    val line = 1.dp.toPx()
    val dash = 4.dp.toPx()
    drawRoundRect(
        color,
        Offset(line / 2, line / 2),
        Size(size.width - line, size.height - line),
        CornerRadius(2.dp.toPx()),
        Stroke(line, pathEffect = PathEffect.dashPathEffect(floatArrayOf(dash, dash))),
    )
}
