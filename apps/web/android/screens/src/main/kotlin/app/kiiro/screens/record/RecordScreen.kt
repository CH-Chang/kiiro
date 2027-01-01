package app.kiiro.screens.record

import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kiiro.data.model.Entry
import app.kiiro.data.model.User
import app.kiiro.data.repository.Book
import app.kiiro.design.Button
import app.kiiro.design.ButtonKind
import app.kiiro.design.CheckField
import app.kiiro.design.Choice
import app.kiiro.design.ControlHeight
import app.kiiro.design.DateControl
import app.kiiro.design.Divider
import app.kiiro.design.ErrorNote
import app.kiiro.design.FlapAmount
import app.kiiro.design.FormSheet
import app.kiiro.design.Icons
import app.kiiro.design.Kiiro
import app.kiiro.design.Loading
import app.kiiro.design.MultiChoice
import app.kiiro.design.Option
import app.kiiro.design.Page
import app.kiiro.design.Panel
import app.kiiro.design.PlainTextField
import app.kiiro.design.Text
import app.kiiro.design.TextControl
import app.kiiro.design.TextInput
import app.kiiro.design.TextLink
import app.kiiro.design.formatDay
import app.kiiro.design.underlined
import app.kiiro.domain.todayInTaipei
import app.kiiro.screens.channels.ChannelDialog
import app.kiiro.screens.channels.ChannelPicker
import app.kiiro.screens.common.QueryView
import app.kiiro.screens.navigation.Navigator
import app.kiiro.screens.nearby.GoogleMapsLabel
import app.kiiro.screens.navigation.Route
import app.kiiro.screens.navigation.Tab

private const val CHANNEL_SHORTLIST = 6

@Composable
fun RecordScreen(route: Route.Record, user: User, navigator: Navigator, onReward: (Double) -> Unit, model: RecordViewModel = hiltViewModel()) {
    val book by model.book.collectAsStateWithLifecycle()
    LaunchedEffect(Unit) { model.load(route) }
    Page(if (route.id == null) "記一筆" else "編輯支出", Modifier.imePadding(), navigator::back) {
        ErrorNote(model.loading.error)
        QueryView(book, onRetry = model::refresh) { loaded ->
            val initial = model.initial
            if (initial != null) {
                val form = remember(initial) { RecordForm(initial, loaded, route.id != null) }
                LaunchedEffect(loaded) { form.book = loaded }
                RecordContent(form, loaded, user, navigator, model, onReward)
            } else if (model.loading.error == null) {
                Loading()
            }
        }
    }
}

@Composable
private fun RecordContent(form: RecordForm, book: Book, user: User, navigator: Navigator, model: RecordViewModel, onReward: (Double) -> Unit) {
    val entries by model.history.collectAsStateWithLifecycle()
    val nearby by model.nearby.collectAsStateWithLifecycle()
    val history = remember(entries, user.id) { entries.filter { it.userId == user.id } }
    val today = remember { todayInTaipei() }
    var deleting by remember { mutableStateOf(false) }
    val request = form.request
    LaunchedEffect(request, form.usable.isEmpty()) { if (form.usable.isNotEmpty()) model.request = request }

    Column(verticalArrangement = Arrangement.spacedBy(32.dp)) {
        Column {
            Divider()
            AmountRow(form)
            FormRow("日期") { DateControl(form.form.date, { date -> date?.let(form::changeDate) }) }
            FormRow("備註") {
                TextControl(form.form.note, { note -> form.update { it.copy(note = note) } }, label = "備註", placeholder = "可以不填", maxLength = 200)
            }
            FormRow("通路") {
                val ranked = remember(book.channels, history, nearby.channels, book.ownedCards) {
                    rankChannels(book.channels, history, nearby.channels, book.ownedCards, today)
                }
                ChannelRow(form, book, ranked.map { Option(it.id, it.name) }, nearby.fromGoogle, navigator)
            }
            FormRow("付款") { PaymentRow(form, book, model) }
            form.posting?.let { FormRow("入帳日") { PostingRow(form, it) } }
            FormRow("帳本") {
                MultiChoice(
                    book.writableLedgers.map { Option(it.id, it.name) },
                    form.form.ledgerIds,
                    { ids -> form.update { it.copy(ledgerIds = ids) } },
                )
                if (book.writableLedgers.size > 1) Note("可以選多本。每本都會出現這筆支出,卡片回饋只算一次。")
            }
        }
        if (form.sources.isNotEmpty()) RankingPanel(form, model.comparison, history, today, navigator)
        ErrorNote(model.saving.error ?: model.comparisonError)
        if (form.isLocked) Text("這筆帳記在你沒有編輯權限的共用帳本,無法修改或刪除。", style = Kiiro.type.sm, color = Kiiro.colors.muted)
        SaveRow(form, model, { deleting = true }) {
            model.save(form.input, !form.editing, form.sources.isNotEmpty()) { saved ->
                if (!form.editing && saved.reward > 0) onReward(saved.reward)
                navigator.finishRecording()
            }
        }
    }
    if (deleting) {
        FormSheet(
            "刪除這筆支出",
            "刪除",
            { model.delete(form.form.id, navigator::finishRecording) },
            { deleting = false },
            model.removing.busy,
            error = model.removing.error,
            danger = true,
        ) {
            Text("會從所有帳本移除,並重新計算之後的卡片回饋。此操作無法復原。")
        }
    }
}

@Composable
private fun FormRow(label: String, content: @Composable ColumnScope.() -> Unit) {
    Row(Modifier.padding(vertical = 10.dp), Arrangement.spacedBy(12.dp)) {
        Box(Modifier.width(44.dp).height(ControlHeight), contentAlignment = Alignment.CenterStart) {
            Text(label, style = Kiiro.type.sm, color = Kiiro.colors.muted)
        }
        Column(Modifier.weight(1f), content = content)
    }
    Divider()
}

@Composable
private fun Note(text: String) = Text(text, Modifier.padding(top = 8.dp), Kiiro.type.xs, Kiiro.colors.muted)

@Composable
private fun AmountRow(form: RecordForm) = FormRow("金額") {
    val focus = remember { FocusRequester() }
    val interaction = remember { MutableInteractionSource() }
    val focused by interaction.collectIsFocusedAsState()
    LaunchedEffect(form) { if (!form.editing && form.amount.isEmpty()) focus.requestFocus() }
    Row(
        Modifier.fillMaxWidth().underlined(focused).padding(bottom = 3.dp),
        horizontalArrangement = Arrangement.spacedBy(8.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text("$", style = Kiiro.type.xl, color = Kiiro.colors.muted)
        PlainTextField(
            value = form.amount,
            onChange = { text -> if (amountPattern.matches(text)) form.amount = text },
            modifier = Modifier.weight(1f).focusRequester(focus),
            style = Kiiro.type.figure(Kiiro.type.x4l),
            label = "金額",
            keyboard = KeyboardOptions(keyboardType = KeyboardType.Decimal),
            interaction = interaction,
        )
    }
    AmountWheel(form.amount) { form.amount = it }
}

private val amountPattern = Regex("""\d{0,9}(\.\d{0,2})?""")

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun ChannelRow(form: RecordForm, book: Book, ranked: List<Option<String>>, fromGoogle: Boolean, navigator: Navigator) {
    var picking by remember { mutableStateOf(false) }
    var adding by remember { mutableStateOf(false) }
    val selected = ranked.find { it.value == form.form.channelId }
    val options = listOf(Option<String?>(null, "未分類")) + shortlist(ranked, selected, CHANNEL_SHORTLIST)
    Choice(options, form.form.channelId, { form.selectChannel(it) })
    FlowRow(Modifier.padding(top = 8.dp), Arrangement.spacedBy(8.dp), Arrangement.spacedBy(4.dp), itemVerticalAlignment = Alignment.CenterVertically) {
        if (ranked.size > CHANNEL_SHORTLIST) Button("全部 ${ranked.size} 個通路", { picking = true })
        Button("新增通路", { adding = true }, kind = ButtonKind.Quiet, icon = Icons.icon_plus)
        TextLink("管理通路", { navigator.show(Tab.Channels) })
        if (fromGoogle) GoogleMapsLabel()
    }
    if (picking) {
        ChannelPicker(book, listOfNotNull(form.form.channelId), { picking = false }) {
            form.selectChannel(it)
            picking = false
        }
    }
    if (adding) {
        ChannelDialog(null, book.categories, { adding = false }) {
            form.selectChannel(it.id, it.region)
            adding = false
        }
    }
}

@Composable
private fun PaymentRow(form: RecordForm, book: Book, model: RecordViewModel) {
    var adding by remember { mutableStateOf(false) }
    Choice(book.tools.map { Option(it.id, it.name) }, form.form.paymentToolId, { id -> form.update { it.copy(paymentToolId = id) } })
    Button("新增付款方式", { adding = true }, Modifier.padding(top = 8.dp), ButtonKind.Quiet, icon = Icons.icon_plus)
    if (form.cardId != null) CheckField("海外消費", form.form.overseas, { overseas -> form.update { it.copy(overseas = overseas) } })
    if (!adding) return
    var name by remember { mutableStateOf("") }
    val save = {
        model.addTool(name) { id ->
            form.update { it.copy(paymentToolId = id) }
            adding = false
        }
    }
    FormSheet("新增付款方式", "新增", save, { adding = false }, model.adding.busy, name.isNotBlank(), model.adding.error) {
        TextInput("名稱", name, { name = it }, hint = "記帳時會搭配信用卡使用", maxLength = 50)
    }
}

@Composable
private fun PostingRow(form: RecordForm, posting: Posting) {
    DateControl(form.form.postedOn, { date -> form.update { it.copy(postedOn = date) } }, min = form.form.date, clearable = true)
    val estimate = if (posting.isEstimate) "預估 ${formatDay(posting.date)} 入帳," else ""
    Note("${estimate}算在 ${formatDay(posting.statement)} 結帳的帳單。")
}

@Composable
private fun RankingPanel(form: RecordForm, comparison: Comparison?, history: List<Entry>, today: String, navigator: Navigator) =
    Panel(if (form.usesBalance) "用哪個付" else "這筆刷哪張") {
        form.rewardNotice?.let { Text(it, Modifier.padding(bottom = 8.dp), Kiiro.type.xs, Kiiro.colors.muted) }
        if (form.isTrial && form.usable.isNotEmpty()) {
            Text("先以 1,000 元試算", Modifier.padding(bottom = 4.dp), Kiiro.type.xs, Kiiro.colors.muted)
        }
        if (form.usable.isEmpty() && form.cardId == null && !form.usesBalance) {
            Text("還沒有卡片。", style = Kiiro.type.sm)
            TextLink("先新增一張", { navigator.show(Tab.Cards) })
            return@Panel
        }
        CardRanking(
            form.rankedCards(comparison, history, today),
            comparison?.quotes.orEmpty(),
            form.cardId,
            form.usesBalance,
            { cardId, ruleId -> form.selectedLedgers.any { it.ignoresRule(cardId, ruleId) } },
        ) { id -> form.update { it.copy(cardId = id) } }
    }

@Composable
private fun SaveRow(form: RecordForm, model: RecordViewModel, onDelete: () -> Unit, onSave: () -> Unit) = Row(
    Modifier.fillMaxWidth(),
    horizontalArrangement = Arrangement.spacedBy(8.dp),
    verticalAlignment = Alignment.CenterVertically,
) {
    val quote = model.comparison?.takeIf { it.request == form.request && !form.isTrial }?.quotes?.get(form.cardId)
    Row(Modifier.weight(1f), Arrangement.spacedBy(4.dp), Alignment.CenterVertically) {
        Text("實付", style = Kiiro.type.sm, color = Kiiro.colors.muted)
        Text("$", style = Kiiro.type.figure(Kiiro.type.x3l))
        FlapAmount(quote?.net ?: form.input.amount)
    }
    if (form.editing && !form.isLocked) Button("刪除", onDelete, kind = ButtonKind.Danger, icon = Icons.icon_trash_2)
    Button("儲存", onSave, Modifier.widthIn(min = 96.dp), ButtonKind.Primary, form.canSave, model.saving.busy)
}
