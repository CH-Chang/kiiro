package app.kiiro.domain

data class LedgerSchedule(val statementDay: Int?, val closings: List<IsoDate>)

fun LedgerSchedule.closingOf(key: String) = closings.find { periodKey(it, statementDay) == key }

private fun LedgerSchedule.endOf(key: String) = closingOf(key) ?: periodRange(key, statementDay).to

fun LedgerSchedule.previousPeriod(key: String) =
    periodKey(addDays(periodRange(key, statementDay).from, -1), statementDay)

fun LedgerSchedule.rangeOf(key: String) = DateRange(from = addDays(endOf(previousPeriod(key)), 1), to = endOf(key))

fun LedgerSchedule.periodOf(date: IsoDate): String {
    val key = periodKey(date, statementDay)
    return if (date <= endOf(key)) key else periodKey(addDays(periodRange(key, statementDay).to, 1), statementDay)
}
