package app.kiiro.design

import app.kiiro.domain.DateRange
import app.kiiro.domain.lastDayOfMonth
import app.kiiro.domain.weekdayOf
import java.math.BigDecimal
import java.math.RoundingMode
import java.text.DecimalFormat
import java.text.DecimalFormatSymbols
import java.util.Locale
import kotlin.math.roundToLong

val weekdays = listOf("日", "一", "二", "三", "四", "五", "六")

private val symbols = DecimalFormatSymbols(Locale.US)
private val amount = ThreadLocal.withInitial { DecimalFormat("#,##0.##", symbols).apply { roundingMode = RoundingMode.HALF_UP } }
private val compact = ThreadLocal.withInitial { DecimalFormat("0.#", symbols).apply { roundingMode = RoundingMode.HALF_UP } }

fun formatAmount(value: Double): String = amount.get()!!.format(if (value == 0.0) 0.0 else value)

fun formatCompact(value: Double): String = when {
    value < 10_000 -> formatAmount(value.roundToLong().toDouble())
    value < 1_000_000 -> compact.get()!!.format(value / 1_000) + "K"
    else -> compact.get()!!.format(value / 1_000_000) + "M"
}

fun formatDay(date: String) = "${date.substring(5, 7).toInt()}月${date.substring(8).toInt()}日${weekdayName(date)}"

fun weekdayName(date: String) = "週${weekdays[weekdayOf(date)]}"

fun monthTitle(month: String) = "${month.take(4).toInt()} 年 ${month.substring(5, 7).toInt()} 月"

fun monthRange(month: String): DateRange {
    val (year, number) = month.split('-').map(String::toInt)
    return DateRange("$month-01", lastDayOfMonth(year, number))
}

fun shiftMonth(month: String, offset: Int): String {
    val (year, number) = month.split('-').map(String::toInt)
    val index = year * 12 + number - 1 + offset
    return "%04d-%02d".format(index / 12, index % 12 + 1)
}

fun formatPlain(value: Double): String = formatAmount(value).replace(",", "")

fun formatExact(value: Double): String = BigDecimal.valueOf(value).stripTrailingZeros().toPlainString()
