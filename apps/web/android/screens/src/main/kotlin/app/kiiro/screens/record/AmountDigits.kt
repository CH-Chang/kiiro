package app.kiiro.screens.record

private val powers = LongArray(10).also { powers ->
    powers[0] = 1
    for (index in 1 until powers.size) powers[index] = powers[index - 1] * 10
}

private fun wholeOf(amount: String) = amount.toDoubleOrNull()?.toLong() ?: 0

fun digitAt(amount: String, place: Int) = (wholeOf(amount) / powers[place] % 10).toInt()

fun replaceDigit(amount: String, place: Int, digit: Int): String {
    val next = wholeOf(amount) + (digit - digitAt(amount, place)) * powers[place]
    return if (next == 0L) "" else next.toString()
}
