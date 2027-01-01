package app.kiiro.domain

enum class ExpiryLevel { Valid, Notice, Warning, Urgent, Expired }

data class ExpiryStatus(val validThrough: IsoDate, val daysLeft: Int, val level: ExpiryLevel)

private fun levelFor(daysLeft: Int) = when {
    daysLeft < 0 -> ExpiryLevel.Expired
    daysLeft <= 7 -> ExpiryLevel.Urgent
    daysLeft <= 30 -> ExpiryLevel.Warning
    daysLeft <= 60 -> ExpiryLevel.Notice
    else -> ExpiryLevel.Valid
}

fun expiryStatus(expiry: String, today: IsoDate): ExpiryStatus {
    require(expiry.length == 5 && expiry[2] == '/') { "Expiry must be MM/YY" }
    val month = expiry.digits(0, 2)
    val year = expiry.digits(3, 5)
    require(month in 1..12 && year >= 0) { "Expiry must be MM/YY" }
    val validThrough = lastDayOfMonth(2000 + year, month)
    val daysLeft = daysBetween(today, validThrough)
    return ExpiryStatus(validThrough, daysLeft, levelFor(daysLeft))
}
