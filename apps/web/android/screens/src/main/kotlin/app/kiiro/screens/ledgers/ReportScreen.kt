package app.kiiro.screens.ledgers

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts.CreateDocument
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kiiro.data.KiiroException
import app.kiiro.data.model.Entry
import app.kiiro.data.model.Ledger
import app.kiiro.data.model.LedgerRole
import app.kiiro.data.model.Member
import app.kiiro.data.model.User
import app.kiiro.data.repository.Book
import app.kiiro.design.Button
import app.kiiro.design.DateInput
import app.kiiro.design.DividedColumn
import app.kiiro.design.EmptyState
import app.kiiro.design.ErrorNote
import app.kiiro.design.FormSheet
import app.kiiro.design.IconButton
import app.kiiro.design.Icons
import app.kiiro.design.Kiiro
import app.kiiro.design.Option
import app.kiiro.design.Page
import app.kiiro.design.Panel
import app.kiiro.design.SelectInput
import app.kiiro.design.Text
import app.kiiro.design.formatAmount
import app.kiiro.design.formatDay
import app.kiiro.domain.closingOf
import app.kiiro.domain.periodRange
import app.kiiro.domain.rangeOf
import app.kiiro.domain.todayInTaipei
import app.kiiro.screens.common.BankLogo
import app.kiiro.screens.common.EntryRow
import app.kiiro.screens.common.QueryView
import app.kiiro.screens.common.ShareBar
import app.kiiro.screens.common.title
import app.kiiro.screens.navigation.Navigator
import java.io.IOException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

@Composable
fun ReportScreen(user: User, navigator: Navigator, model: LedgersViewModel = hiltViewModel()) {
    val query by model.book.collectAsStateWithLifecycle()
    val ledger = query?.data?.ledger
    Page(ledger?.let { "${it.name} 報表" } ?: "報表", onBack = navigator::back) {
        QueryView(query) { book -> ledger?.let { key(it.id) { LedgerReport(it, book, user, model) } } }
    }
}

@Composable
private fun LedgerReport(ledger: Ledger, book: Book, user: User, model: LedgersViewModel) {
    val today = remember { todayInTaipei() }
    val periods = remember(ledger.schedule) { ledger.schedule.recentPeriods(today) }
    var period by remember { mutableStateOf<String?>(periods.first()) }
    val options = periods.map { key -> ledger.schedule.rangeOf(key).let { Option<String?>(key, "${it.from} 至 ${it.to}") } } + Option(null, "全部")
    val entries by remember(ledger.schedule, period) { model.entries(ledger, period?.let { ledger.schedule.rangeOf(it) }) }
        .collectAsStateWithLifecycle(null)
    val members by remember(ledger.id) { model.members(ledger) }.collectAsStateWithLifecycle(null)
    Column(verticalArrangement = Arrangement.spacedBy(24.dp)) {
        SelectInput("期間", options, period, { period = it })
        period?.let { key(it) { EarlyClosing(ledger, it, today, model) } }
        QueryView(entries) { Statement(ledger, book, user, period, it, members?.data.orEmpty(), model) }
    }
}

@Composable
private fun EarlyClosing(ledger: Ledger, period: String, today: String, model: LedgersViewModel) {
    if (ledger.role != LedgerRole.Owner) return
    val action = remember { model.action() }
    val closing = ledger.schedule.closingOf(period)
    if (closing != null) {
        Text("${formatDay(closing)} 提早結帳,之後的支出算到下一期。", style = Kiiro.type.sm)
        Button("取消提早結帳", { action.run<Unit> { model.reopen(ledger, closing) } }, busy = action.busy)
        ErrorNote(action.error)
        return
    }
    val (from, to) = periodRange(period, ledger.statementDay)
    if (today < from || today >= to) return
    var date by remember { mutableStateOf<String?>(null) }
    Button("提早結帳", { date = today })
    val chosen = date ?: return
    FormSheet(
        "提早結帳",
        "結帳",
        { action.run<Unit>({ date = null }) { model.close(ledger, chosen) } },
        { date = null },
        action.busy,
        chosen in from..to,
        action.error,
    ) {
        DateInput("這期算到哪一天", chosen, { picked -> picked?.let { date = it } }, min = from)
        Text("包含當天。隔天起的支出算到下一期,不影響信用卡的結帳日與回饋。", style = Kiiro.type.sm, color = Kiiro.colors.muted)
    }
}

private fun reportGroups(ledger: Ledger, book: Book, entries: List<Entry>, members: List<Member>): List<Pair<String, List<GroupTotal>>> {
    val names = members.associate { it.userId to it.name }
    val nameOf = { id: String -> names[id] ?: "已離開的成員" }
    val cards = totalBy(entries) { entry ->
        cardOf(entry).let { if (ledger.shared && entry.card != null) it.copy(detail = "${it.detail} · ${nameOf(entry.userId)}") else it }
    }
    return listOfNotNull(
        "依銀行" to totalBy(entries, ::bankOf),
        "依卡片" to cards,
        "依付款方式" to totalBy(entries, ::toolOf),
        "依類別" to totalByCategory(entries, book.categories),
        ("依成員" to totalBy(entries) { Group(it.userId, nameOf(it.userId)) }).takeIf { ledger.shared },
    )
}

@Composable
private fun Statement(ledger: Ledger, book: Book, user: User, period: String?, entries: List<Entry>, members: List<Member>, model: LedgersViewModel) {
    if (entries.isEmpty()) {
        EmptyState("這段期間沒有支出")
        return
    }
    val groups = remember(ledger, book.categories, entries, members) { reportGroups(ledger, book, entries, members) }
    val detaching = remember { model.action() }
    Column(verticalArrangement = Arrangement.spacedBy(32.dp)) {
        Summary(ledger, entries)
        for ((title, totals) in groups) TotalsPanel(title, totals)
        Panel("明細 ${entries.size} 筆", action = { ExportButton("${ledger.name}-${period ?: "all"}.csv", entries, model) }) {
            ErrorNote(detaching.error)
            DividedColumn(entries) { entry ->
                EntryRow(entry, showDate = true) {
                    if (ledger.role == LedgerRole.Owner && entry.userId != user.id) {
                        IconButton(
                            Icons.icon_list_x,
                            "將 ${entry.title} 移出帳本",
                            { detaching.run<Unit> { model.detach(ledger, entry) } },
                            iconSize = 18.dp,
                            enabled = !detaching.busy,
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun Summary(ledger: Ledger, entries: List<Entry>) = Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
    val figures = listOfNotNull(
        "原價" to entries.sumOf { it.amount },
        ("回饋" to entries.sumOf { it.reward }).takeIf { !ledger.ignoreRewards },
        "實付" to entries.sumOf { it.net },
    )
    Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
        for ((label, total) in figures) {
            Column(Modifier.weight(1f)) {
                Text(label, style = Kiiro.type.sm, color = Kiiro.colors.muted)
                Text("$${formatAmount(total)}", style = Kiiro.type.figure(Kiiro.type.lg), maxLines = 1)
            }
        }
    }
    val note = when {
        ledger.ignoreRewards -> "此帳本已關閉回饋顯示,報表不扣除回饋。"
        ledger.ignoredRules.isNotEmpty() -> "此帳本已自訂忽略部分卡片或規則的回饋。"
        else -> null
    }
    note?.let { Text(it, style = Kiiro.type.xs, color = Kiiro.colors.muted) }
}

@Composable
private fun TotalsPanel(title: String, totals: List<GroupTotal>) = Panel(title) {
    val sum = totals.sumOf { it.amount }
    DividedColumn(totals) { total -> TotalRow(total, sum) }
}

@Composable
private fun TotalRow(total: GroupTotal, sum: Double) = Column(Modifier.padding(vertical = 10.dp), Arrangement.spacedBy(4.dp)) {
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
        BankLogo(total.group.bankCode)
        Text(total.group.name, Modifier.weight(1f), weight = FontWeight.Medium, maxLines = 1)
        Text("實付", style = Kiiro.type.xs, color = Kiiro.colors.muted)
        Text("$${formatAmount(total.net)}", style = Kiiro.type.figure(Kiiro.type.lg))
    }
    ShareBar(total.amount / sum)
    Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
        val detail = listOfNotNull(total.detail, "${total.entries.size} 筆").joinToString(" · ")
        val saved = if (total.reward > 0) " · 省 ${formatAmount(total.reward)} · ${"%.1f".format(total.reward / total.amount * 100)}%" else ""
        Text(detail, Modifier.weight(1f), Kiiro.type.xs, Kiiro.colors.muted, maxLines = 1)
        Text("原價 $${formatAmount(total.amount)}$saved", style = Kiiro.type.xs, color = Kiiro.colors.muted)
    }
}

@Composable
private fun ExportButton(name: String, entries: List<Entry>, model: LedgersViewModel) = Column(horizontalAlignment = Alignment.End) {
    val resolver = LocalContext.current.contentResolver
    val exporting = remember { model.action() }
    val saver = rememberLauncherForActivityResult(CreateDocument("text/csv")) { uri ->
        if (uri != null) {
            exporting.run<Unit> {
                withContext(Dispatchers.IO) {
                    try {
                        resolver.openOutputStream(uri)?.use { it.write("\uFEFF${toCsv(entries)}".toByteArray()) }
                    } catch (_: IOException) {
                        throw KiiroException("無法儲存檔案,請換個位置再試")
                    }
                }
            }
        }
    }
    Button("匯出 CSV", { saver.launch(name) }, busy = exporting.busy, icon = Icons.icon_download)
    ErrorNote(exporting.error)
}
