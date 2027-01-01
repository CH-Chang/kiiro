package app.kiiro.domain

import kotlin.time.Clock
import kotlin.time.Instant

typealias IsoDate = String

private const val TAIPEI_OFFSET_SECONDS = 8 * 3_600
private const val SECONDS_PER_DAY = 86_400

data class DateParts(val year: Int, val month: Int, val day: Int)

data class DateRange(val from: IsoDate, val to: IsoDate)

private fun Int.pad(length: Int = 2) = toString().padStart(length, '0')

private fun isoDateOf(year: Int, month: Int, day: Int): IsoDate = "${year.pad(4)}-${month.pad()}-${day.pad()}"

private fun isLeapYear(year: Int) = year % 4 == 0 && (year % 100 != 0 || year % 400 == 0)

fun daysInMonth(year: Int, month: Int) = when (month) {
    2 -> if (isLeapYear(year)) 29 else 28
    4, 6, 9, 11 -> 30
    else -> 31
}

internal fun String.digits(from: Int, until: Int): Int {
    var value = 0
    for (index in from until until) {
        val digit = this[index] - '0'
        if (digit !in 0..9) return -1
        value = value * 10 + digit
    }
    return value
}

fun parseIsoDate(date: IsoDate): DateParts {
    require(date.length == 10 && date[4] == '-' && date[7] == '-') { "Invalid date: $date" }
    val year = date.digits(0, 4)
    val month = date.digits(5, 7)
    val day = date.digits(8, 10)
    require(year >= 0 && month in 1..12 && day in 1..daysInMonth(year, month)) { "Invalid date: $date" }
    return DateParts(year, month, day)
}

private fun epochDayOf(date: IsoDate): Int {
    val (year, month, day) = parseIsoDate(date)
    val shifted = if (month <= 2) year - 1 else year
    val era = shifted.floorDiv(400)
    val yearOfEra = shifted - era * 400
    val dayOfYear = (153 * (if (month > 2) month - 3 else month + 9) + 2) / 5 + day - 1
    return era * 146_097 + yearOfEra * 365 + yearOfEra / 4 - yearOfEra / 100 + dayOfYear - 719_468
}

private fun dateOfEpochDay(epochDay: Int): IsoDate {
    val shifted = epochDay + 719_468
    val era = shifted.floorDiv(146_097)
    val dayOfEra = shifted - era * 146_097
    val yearOfEra = (dayOfEra - dayOfEra / 1_460 + dayOfEra / 36_524 - dayOfEra / 146_096) / 365
    val dayOfYear = dayOfEra - (365 * yearOfEra + yearOfEra / 4 - yearOfEra / 100)
    val shiftedMonth = (5 * dayOfYear + 2) / 153
    val month = if (shiftedMonth < 10) shiftedMonth + 3 else shiftedMonth - 9
    val year = yearOfEra + era * 400 + if (month <= 2) 1 else 0
    return isoDateOf(year, month, dayOfYear - (153 * shiftedMonth + 2) / 5 + 1)
}

fun monthKey(date: IsoDate): String {
    val (year, month) = parseIsoDate(date)
    return "${year.pad(4)}-${month.pad()}"
}

fun statementKey(date: IsoDate, statementDay: Int): IsoDate {
    var (year, month, day) = parseIsoDate(date)
    if (day > minOf(statementDay, daysInMonth(year, month))) {
        month += 1
        if (month > 12) {
            month = 1
            year += 1
        }
    }
    return isoDateOf(year, month, minOf(statementDay, daysInMonth(year, month)))
}

fun weekdayOf(date: IsoDate) = (epochDayOf(date) + 4).mod(7)

fun addDays(date: IsoDate, days: Int): IsoDate = dateOfEpochDay(epochDayOf(date) + days)

fun daysBetween(from: IsoDate, to: IsoDate) = epochDayOf(to) - epochDayOf(from)

fun lastDayOfMonth(year: Int, month: Int): IsoDate = isoDateOf(year, month, daysInMonth(year, month))

fun periodKey(date: IsoDate, statementDay: Int?) =
    if (statementDay == null) monthKey(date) else statementKey(date, statementDay)

fun periodRange(key: String, statementDay: Int?): DateRange {
    val (year, month) = key.split('-').map(String::toInt)
    if (statementDay == null) return DateRange("$key-01", lastDayOfMonth(year, month))
    val previous = if (month == 1) isoDateOf(year - 1, 12, 1) else isoDateOf(year, month - 1, 1)
    return DateRange(
        from = addDays(statementKey(previous, statementDay), 1),
        to = statementKey(isoDateOf(year, month, 1), statementDay),
    )
}

private fun taipeiSeconds(instant: Instant) = instant.epochSeconds + TAIPEI_OFFSET_SECONDS

fun todayInTaipei(now: Instant = Clock.System.now()): IsoDate =
    dateOfEpochDay(taipeiSeconds(now).floorDiv(SECONDS_PER_DAY.toLong()).toInt())

fun minuteOfDayInTaipei(instant: Instant) = taipeiSeconds(instant).mod(SECONDS_PER_DAY) / 60
