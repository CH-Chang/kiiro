package app.kiiro.screens.rules

import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import app.kiiro.data.model.Requirement
import app.kiiro.data.model.toDomain
import app.kiiro.data.repository.Book
import app.kiiro.design.CheckField
import app.kiiro.design.Choice
import app.kiiro.design.DateInput
import app.kiiro.design.Kiiro
import app.kiiro.design.Labelled
import app.kiiro.design.MultiChoice
import app.kiiro.design.Option
import app.kiiro.design.SelectInput
import app.kiiro.design.Text
import app.kiiro.design.TextInput
import app.kiiro.design.formatExact
import app.kiiro.design.weekdays
import app.kiiro.domain.CapBasis
import app.kiiro.domain.CardKind
import app.kiiro.domain.PlanPolicy
import app.kiiro.domain.Region
import app.kiiro.domain.RewardPeriod
import app.kiiro.domain.isRequirementMet
import app.kiiro.domain.todayInTaipei
import app.kiiro.screens.channels.ChannelsField
import app.kiiro.screens.common.categoryOptions

private val currentPeriodNames = mapOf(RewardPeriod.Month to "本月", RewardPeriod.Statement to "本期帳單", RewardPeriod.Campaign to "這次活動")
private val numberKeyboard = KeyboardOptions(keyboardType = KeyboardType.Number)

private fun periodsOf(draft: RuleDraft) =
    periodNames.filterKeys { draft.kind == CardKind.Card || it != RewardPeriod.Statement }.map { Option(it.key, it.value) }

private fun toolsOf(draft: RuleDraft, book: Book) = book.tools.filter { draft.kind in it.sources }.map { Option(it.id, it.name) }

@Composable
private fun Hint(text: String) = Text(text, style = Kiiro.type.xs, color = Kiiro.colors.muted)

@Composable
private fun NumberInput(label: String, value: Double?, onChange: (Double?) -> Unit) {
    var text by remember { mutableStateOf(value?.takeIf { it > 0 }?.let(::formatExact).orEmpty()) }
    TextInput(
        label,
        text,
        {
            text = it
            onChange(it.toDoubleOrNull()?.takeIf { number -> number > 0 })
        },
        maxLength = 10,
        keyboard = decimalKeyboard,
    )
}

@Composable
fun RulePartEditor(part: RulePart, draft: RuleDraft, book: Book) = when (part) {
    RulePart.Tool -> Labelled("付款方式") {
        MultiChoice(toolsOf(draft, book), draft.rule.match.paymentToolIds, { ids -> draft.updateMatch { it.copy(paymentToolIds = ids) } })
    }
    RulePart.Place -> PlaceEditor(draft, book)
    RulePart.Region -> Labelled("地區") {
        Choice(
            listOf(Option<Region?>(null, "不限"), Option(Region.Domestic, "國內"), Option(Region.Overseas, "海外")),
            draft.rule.match.region,
            { region -> draft.updateMatch { it.copy(region = region) } },
        )
    }
    RulePart.Cap -> CapEditor(draft)
    RulePart.Dates -> DatesEditor(draft)
    RulePart.Weekdays -> Labelled("限定星期") {
        MultiChoice(
            weekdays.mapIndexed { day, name -> Option(day, name) },
            draft.rule.match.weekdays,
            { days -> draft.updateMatch { it.copy(weekdays = days.sorted()) } },
        )
    }
    RulePart.Requirement -> RequirementEditor(draft)
    RulePart.Target -> TargetEditor(draft)
    RulePart.Minimum -> NumberInput("單筆最低消費(元)", draft.rule.minAmount) { amount -> draft.update { it.copy(minAmount = amount) } }
    RulePart.Stack -> SelectInput("和其他規則如何計算", Stacking.entries.map { Option(it, it.title) }, draft.stacking, draft::stack)
    RulePart.Exclude -> ExcludeEditor(draft, book)
    RulePart.Plan -> PlanEditor(draft)
}

@Composable
private fun PlaceEditor(draft: RuleDraft, book: Book) {
    val match = draft.rule.match
    ChannelsField("通路", book, match.channelIds) { ids -> draft.updateMatch { it.copy(channelIds = ids) } }
    Labelled("通路類別") {
        MultiChoice(categoryOptions(book.categories), match.categoryIds, { ids -> draft.updateMatch { it.copy(categoryIds = ids) } })
    }
    Hint("通路和類別符合其中一個即可,選上層類別會包含底下的子類別。沒有選取代表不限制。")
}

@Composable
private fun ExcludeEditor(draft: RuleDraft, book: Book) {
    val match = draft.rule.match
    Labelled("排除付款方式") {
        MultiChoice(toolsOf(draft, book), match.excludedPaymentToolIds, { ids -> draft.updateMatch { it.copy(excludedPaymentToolIds = ids) } })
    }
    ChannelsField("排除通路", book, match.excludedChannelIds) { ids -> draft.updateMatch { it.copy(excludedChannelIds = ids) } }
    Labelled("排除類別") {
        MultiChoice(categoryOptions(book.categories), match.excludedCategoryIds, { ids -> draft.updateMatch { it.copy(excludedCategoryIds = ids) } })
    }
}

@Composable
private fun CapEditor(draft: RuleDraft) {
    val cap = draft.cap
    val existing = draft.caps.map { saved ->
        val names = draft.sharedBy(saved.id)
        Option<String?>(saved.id, if (names.isEmpty()) "目前的上限" else "與「${names.joinToString("、")}」共用")
    }
    val created = cap?.id?.takeIf { id -> draft.caps.none { it.id == id } } ?: "new"
    SelectInput("回饋上限", listOf(Option<String?>(null, "無上限")) + existing + Option(created, "新的上限"), cap?.id, draft::selectCap)
    cap ?: return
    SelectInput(
        "上限算法",
        listOf(Option(CapBasis.Reward, "最多回饋多少"), Option(CapBasis.Spend, "消費多少以內")),
        cap.basis,
        { draft.cap = cap.copy(basis = it) },
    )
    key(cap.id) {
        NumberInput(if (cap.basis == CapBasis.Spend) "消費額度(元)" else "最多回饋(${unitNames[draft.rule.unit]})", cap.limit) {
            draft.cap = draft.cap?.copy(limit = it ?: 0.0)
        }
    }
    SelectInput("計算週期", periodsOf(draft), cap.period, { draft.cap = cap.copy(period = it) })
}

@Composable
private fun DatesEditor(draft: RuleDraft) {
    val rule = draft.rule
    DateInput("開始日", rule.startDate, { date -> draft.update { it.copy(startDate = date) } }, clearable = true)
    DateInput("結束日", rule.endDate, { date -> draft.update { it.copy(endDate = date) } }, min = rule.startDate.orEmpty(), clearable = true)
}

@Composable
private fun RequirementEditor(draft: RuleDraft) {
    val requirement = draft.rule.requirement
    val today = remember { todayInTaipei() }
    SelectInput(
        "登錄、自動扣繳等條件",
        listOf(Option<RewardPeriod?>(null, "不需要")) + periodsOf(draft).map { Option(it.value, "${it.name}確認一次") },
        requirement?.period,
        { period -> draft.update { it.copy(requirement = period?.let { chosen -> Requirement(chosen, emptyList(), requirement?.url) }) } },
    )
    requirement ?: return
    TextInput(
        "登錄網址",
        requirement.url.orEmpty(),
        { url -> draft.update { it.copy(requirement = requirement.copy(url = url.trim().ifEmpty { null })) } },
        hint = "登錄網址格式不正確".takeIf { !draft.hasValidUrl },
        maxLength = 500,
        keyboard = KeyboardOptions(KeyboardCapitalization.None, autoCorrectEnabled = false, keyboardType = KeyboardType.Uri),
    )
    CheckField(
        "${currentPeriodNames[requirement.period]}已達成",
        draft.rule.toDomain().isRequirementMet(draft.statementDay, today),
        { met -> draft.update { it.withRequirement(met, draft.statementDay, today) } },
    )
}

@Composable
private fun TargetEditor(draft: RuleDraft) {
    val target = draft.rule.spendTarget
    NumberInput("累積消費滿(元)", target?.amount) { amount -> draft.updateTarget { it.copy(amount = amount ?: 0.0) } }
    TextInput(
        "累積筆數滿(筆)",
        target?.count?.toString().orEmpty(),
        { count -> draft.updateTarget { it.copy(count = count.toIntOrNull()?.takeIf { number -> number in 1..1_000 }) } },
        maxLength = 4,
        keyboard = numberKeyboard,
    )
    if (target != null) {
        NumberInput("每筆至少(元)", target.minPurchase) { amount -> draft.updateTarget { it.copy(minPurchase = amount) } }
        SelectInput("累積週期", periodsOf(draft), target.period, { period -> draft.updateTarget { it.copy(period = period) } })
        SelectInput(
            "計算範圍",
            listOf(Option(false, "這張卡的所有消費"), Option(true, "只算符合這條規則的消費")),
            target.scope == "rule",
            { matchingOnly -> draft.updateTarget { it.copy(scope = "rule".takeIf { matchingOnly }) } },
        )
    }
    Hint("金額和筆數都有填時,兩項都要達成。達標後整期都有回饋。")
}

@Composable
private fun PlanEditor(draft: RuleDraft) {
    TextInput(
        "所屬方案",
        draft.rule.planId.orEmpty(),
        { plan -> draft.update { it.copy(planId = plan.ifEmpty { null }) } },
        hint = "適用需要切換方案的卡片",
        maxLength = 50,
    )
    if (draft.rule.planId == null) return
    SelectInput(
        "方案認定方式",
        listOf(Option(PlanPolicy.Daily, "依消費當天的方案"), Option(PlanPolicy.MonthEnd, "依當月最後一次設定")),
        draft.planPolicy,
        { draft.planPolicy = it },
    )
}
