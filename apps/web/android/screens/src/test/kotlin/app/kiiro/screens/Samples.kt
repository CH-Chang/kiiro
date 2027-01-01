package app.kiiro.screens

import app.kiiro.data.model.Card
import app.kiiro.data.model.CardLabel
import app.kiiro.data.model.Category
import app.kiiro.data.model.Channel
import app.kiiro.data.model.Entry
import app.kiiro.data.model.Matcher
import app.kiiro.data.model.PaymentTool
import app.kiiro.data.model.Rule
import app.kiiro.data.repository.Book
import app.kiiro.domain.PlanPolicy
import app.kiiro.domain.RewardUnit
import app.kiiro.domain.Rounding

const val TODAY = "2027-01-15"

fun rule(id: String = "rule", rate: Double = 3.0, match: Matcher = Matcher()) =
    Rule(id, "網購加碼", rate, RewardUnit.Cash, 1.0, "bonus", match)

fun card(id: String = "card", name: String = "測試卡", rules: List<Rule> = listOf(rule())) = Card(
    id = id,
    catalogId = null,
    bankCode = "812",
    bankName = "台新",
    name = name,
    note = "",
    overseasFeeRate = 1.5,
    statementDay = 7,
    rounding = Rounding.Round,
    planPolicy = PlanPolicy.Daily,
    planSwitches = emptyList(),
    rules = rules,
    caps = emptyList(),
)

fun entry(id: String, amount: Double, categoryId: String? = null, channel: String = "全聯", label: CardLabel? = CardLabel("812", "台新", "測試卡")) =
    Entry(id, "me", "2027-01-10", amount, 0.0, amount / 100, amount * 0.99, channel, categoryId, "LINE Pay · 測試卡", "", label)

val categories = listOf(
    Category("food", "餐飲", "utensils", "stone"),
    Category("drink", "飲料", "coffee", "stone", parentId = "food"),
)

fun book(cards: List<Card> = listOf(card())) = Book(
    ledgers = emptyList(),
    ledger = null,
    cards = cards,
    channels = listOf(Channel("pxmart", "food", "全聯"), Channel("tea", "drink", "50嵐")),
    categories = categories,
    tools = listOf(PaymentTool("line-pay", "LINE Pay", true)),
)
