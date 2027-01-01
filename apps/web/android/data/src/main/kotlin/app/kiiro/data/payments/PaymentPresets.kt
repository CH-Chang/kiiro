package app.kiiro.data.payments

private const val PAYMENT = "付款|消費|刷卡|交易"

val defaultPaymentRule = PaymentRule(
    includePattern = PAYMENT,
    excludePattern = "退款|退刷|失敗|取消|驗證碼",
    amountPattern = """(?:NT\$?|TWD|\$|金額\D{0,5})\s*(\d[\d,]*(?:\.\d+)?)|(\d[\d,]*(?:\.\d+)?)\s*元""",
    itemPattern = """(?:商店|店家|商家|特店|項目|品項)(?:名稱)?[:：\s]*([^\n]+)""",
)

val presetPaymentRules = listOf(
    defaultPaymentRule.copy(id = "line-pay", name = "LINE Pay", packageName = "com.linepaytw.upay", paymentToolId = "line-pay"),
    defaultPaymentRule.copy(
        id = "line",
        name = "LINE 裡的 LINE Pay 訊息",
        packageName = "jp.naver.line.android",
        paymentToolId = "line-pay",
        includePattern = """LINE ?(?:Pay|錢包)[\s\S]*(?:付款|消費|刷卡|交易)""",
    ),
)
