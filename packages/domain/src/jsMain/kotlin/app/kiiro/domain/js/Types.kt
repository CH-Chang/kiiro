package app.kiiro.domain.js

external interface JsMatcher {
    val channelIds: Array<String>?
    val categoryIds: Array<String>?
    val paymentToolIds: Array<String>?
    val excludedChannelIds: Array<String>?
    val excludedCategoryIds: Array<String>?
    val excludedPaymentToolIds: Array<String>?
    val weekdays: Array<Int>?
    val region: String?
}

external interface JsSpendTarget {
    val amount: Double?
    val count: Int?
    val minPurchase: Double?
    val scope: String?
    val period: String
}

external interface JsRequirement {
    val period: String
    val metIn: Array<String>
    val url: String?
}

external interface JsRule {
    val id: String
    val name: String
    val rate: Double
    val unit: String
    val unitValue: Double
    val stackGroup: String
    val match: JsMatcher
    val capId: String?
    val planId: String?
    val minAmount: Double?
    val spendTarget: JsSpendTarget?
    val requirement: JsRequirement?
    val startDate: String?
    val endDate: String?
}

external interface JsCap {
    val id: String
    val limit: Double
    val basis: String
    val period: String
}

external interface JsPlanSwitch {
    val planId: String
    val from: String
}

external interface JsCard {
    val statementDay: Int
    val postingDays: Int?
    val rounding: String
    val planPolicy: String
    val planSwitches: Array<JsPlanSwitch>
    val rules: Array<JsRule>
    val caps: Array<JsCap>
}

external interface JsPurchase {
    val amount: Double
    val date: String
    val postedOn: String?
    val channelId: String?
    val categoryId: String?
    val paymentToolId: String
    val overseas: Boolean
}

external interface JsLine {
    var ruleId: String
    var unit: String
    var units: Double
    var amount: Double
    var exact: Double?
    var statement: String?
    var capId: String?
    var capPeriod: String?
    var capUsed: Double?
}

external interface JsSchedule {
    val statementDay: Int?
    val closings: Array<String>
}

external interface JsPaymentTool {
    val id: String
    val needsCard: Boolean
}

external interface JsChannel {
    val id: String
    val categoryId: String
}

external interface JsRecordedPurchase {
    val channelId: String?
    val channelName: String
    val cardId: String?
    val paymentToolId: String
    val note: String
    val amount: Double
    val date: String
    val createdAt: String
}

external interface JsDateParts {
    var year: Int
    var month: Int
    var day: Int
}

external interface JsDateRange {
    var from: String
    var to: String
}

external interface JsExpiryStatus {
    var validThrough: String
    var daysLeft: Int
    var level: String
}

external interface JsTargetProgress {
    var amount: Double
    var count: Int
}

external interface JsSuggestion {
    var channelId: String?
    var channelName: String
    var note: String
    var amount: Double
    var cardId: String?
    var paymentToolId: String
    var days: Int
}

external interface JsPosting {
    val postingDays: Int?
}

external interface JsPosted {
    val date: String
    val postedOn: String?
}

external interface JsCategory {
    val id: String
    val parentId: String?
}
