package app.kiiro.domain

enum class CardKind { Card, Account }

private val cardOnly = setOf("apple-pay", "google-pay", "samsung-pay", "wow-pay", "physical-card", "online-card")

fun sourcesOf(paymentToolId: String, needsCard: Boolean): List<CardKind> = when {
    paymentToolId == "line-pay-money" -> listOf(CardKind.Account)
    !needsCard -> emptyList()
    paymentToolId in cardOnly -> listOf(CardKind.Card)
    else -> listOf(CardKind.Card, CardKind.Account)
}
