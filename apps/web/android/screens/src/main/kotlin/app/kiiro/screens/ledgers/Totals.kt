package app.kiiro.screens.ledgers

import app.kiiro.data.model.Category
import app.kiiro.data.model.Entry
import app.kiiro.design.formatAmount
import app.kiiro.domain.LedgerSchedule
import app.kiiro.domain.periodOf
import app.kiiro.domain.previousPeriod

private const val PERIODS = 24

data class Group(val key: String, val name: String, val bankCode: String = "", val detail: String? = null)

data class GroupTotal(val group: Group, val entries: List<Entry>, val detail: String? = group.detail) {
    val amount = entries.sumOf { it.amount }
    val reward = entries.sumOf { it.reward }
    val net = entries.sumOf { it.net }
}

private val withoutCard = Group("", "未指定卡片或帳戶")

fun LedgerSchedule.recentPeriods(today: String): List<String> = generateSequence(periodOf(today), ::previousPeriod).take(PERIODS).toList()

fun totalBy(entries: List<Entry>, groupOf: (Entry) -> Group): List<GroupTotal> {
    val groups = LinkedHashMap<String, Pair<Group, MutableList<Entry>>>()
    for (entry in entries) {
        val group = groupOf(entry)
        groups.getOrPut(group.key) { group to mutableListOf() }.second += entry
    }
    return groups.values.map { (group, items) -> GroupTotal(group, items) }.sortedByDescending { it.amount }
}

fun bankOf(entry: Entry) = entry.card?.let { Group(it.bankName, it.bankName, it.bankCode) } ?: withoutCard

fun cardOf(entry: Entry) = entry.card?.let { Group("${entry.userId}\n${it.bankName}\n${it.name}", it.name, it.bankCode, it.bankName) } ?: withoutCard

fun toolOf(entry: Entry) = entry.paymentName.substringBefore(" · ").let { Group(it, it) }

fun totalByCategory(entries: List<Entry>, categories: List<Category>): List<GroupTotal> {
    val byId = categories.associateBy { it.id }
    val parentOf = { entry: Entry -> byId[byId[entry.categoryId]?.parentId] }
    return totalBy(entries) { entry ->
        val top = parentOf(entry) ?: byId[entry.categoryId]
        val name = top?.name ?: if (entry.categoryId == null) "未分類" else "其他類別"
        Group(top?.id ?: name, name)
    }.map { total ->
        val parts = totalBy(total.entries.filter { parentOf(it) != null }) { byId.getValue(checkNotNull(it.categoryId)).let { category -> Group(category.id, category.name) } }
        if (parts.isEmpty()) total else total.copy(detail = parts.joinToString("、") { "${it.group.name} $${formatAmount(it.amount)}" })
    }
}

private const val FORMULA_STARTS = "=+-@\t\r"

private fun escapeCell(value: String): String {
    val text = if (value.isNotEmpty() && value[0] in FORMULA_STARTS) "'$value" else value
    return "\"${text.replace("\"", "\"\"")}\""
}

private fun plain(value: Double) = value.toBigDecimal().stripTrailingZeros().toPlainString()

fun toCsv(entries: List<Entry>): String {
    val header = listOf("日期", "通路", "備註", "付款方式", "原價", "海外手續費", "回饋", "實付").joinToString(",") { escapeCell(it) }
    val rows = entries.map { entry ->
        val texts = listOf(entry.date, entry.channelName, entry.note, entry.paymentName).map(::escapeCell)
        val numbers = listOf(entry.amount, entry.fee, entry.reward, entry.net).map { "\"${plain(it)}\"" }
        (texts + numbers).joinToString(",")
    }
    return (listOf(header) + rows).joinToString("\r\n")
}
