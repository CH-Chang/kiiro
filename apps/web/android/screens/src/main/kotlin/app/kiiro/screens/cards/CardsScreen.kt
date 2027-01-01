package app.kiiro.screens.cards

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kiiro.data.model.Card
import app.kiiro.design.Button
import app.kiiro.design.ButtonKind
import app.kiiro.design.EmptyState
import app.kiiro.design.Icons
import app.kiiro.design.Kiiro
import app.kiiro.design.Option
import app.kiiro.design.Page
import app.kiiro.design.SelectInput
import app.kiiro.design.Text
import app.kiiro.design.Typography
import app.kiiro.design.onPress
import app.kiiro.design.underlined
import app.kiiro.domain.todayInTaipei
import app.kiiro.screens.common.BankLogo
import app.kiiro.screens.common.PAGE_TRANSITION
import app.kiiro.screens.common.QueryView
import app.kiiro.screens.navigation.Navigator
import app.kiiro.screens.navigation.Route
import app.kiiro.screens.navigation.Tab
import kotlinx.coroutines.delay

@Composable
fun CardsScreen(cardId: String?, navigator: Navigator, model: CardsViewModel = hiltViewModel()) {
    val query by model.book.collectAsStateWithLifecycle()
    val saved by model.cardSecrets.collectAsStateWithLifecycle()
    val secrets = saved.orEmpty()
    var adding by remember { mutableStateOf(false) }
    var editing by remember { mutableStateOf(false) }
    var selectedId by rememberSaveable { mutableStateOf(cardId) }
    var view by remember { mutableStateOf(CardView()) }
    var stage by rememberSaveable { mutableIntStateOf(0) }
    Page(
        "我的卡片",
        actions = { Button("新增卡片", { adding = true }, kind = ButtonKind.Primary, icon = Icons.icon_plus) },
    ) {
        CardTabs(showsRules = false, navigator)
        ExpiryNotice(navigator, model) {
            view = CardView()
            selectedId = it
        }
        QueryView(query, model::refresh) { book ->
            if (book.ownedCards.isEmpty()) {
                EmptyState("先設定卡片的回饋規則,再加入我的卡片,記帳時就會自動計算回饋。")
                return@QueryView
            }
            LaunchedEffect(Unit) {
                if (stage > 1) return@LaunchedEffect
                withFrameNanos {}
                stage = 1
                delay(PAGE_TRANSITION)
                stage = 2
            }
            val shown = remember(book.ownedCards, secrets, view) { viewCards(book.ownedCards, secrets, view, todayInTaipei()) }
            val card = shown.find { it.id == selectedId } ?: shown.firstOrNull()
            Column(verticalArrangement = Arrangement.spacedBy(32.dp)) {
                if (book.ownedCards.size > 1) CardFilter(book.ownedCards, view) { view = it }
                if (card == null) {
                    EmptyState("沒有符合條件的卡片。") { Button("顯示全部", { view = CardView() }) }
                    return@Column
                }
                key(shown.map { it.id }) { CardWheel(shown, card.id, secrets, { selectedId = it }, { editing = true }) }
                if (stage > 0) key(card.id) { MyCard(card, secrets[card.id], book, navigator, model) { editing = true } }
                if (editing && saved != null) MyCardDialog(card, secrets[card.id], model, { editing = false }) { editing = false }
                if (stage > 1 && shown.size > 1) CardComparison(shown, book) { selectedId = it }
            }
        }
    }
    val book = query?.data
    if (adding && book != null && saved != null) {
        AddMyCardDialog(book.cards, secrets, model, navigator, { adding = false }) {
            view = CardView()
            selectedId = it
            adding = false
        }
    }
}

@Composable
fun CardTabs(showsRules: Boolean, navigator: Navigator) = Row(horizontalArrangement = Arrangement.spacedBy(24.dp)) {
    CardTab("我的卡片", !showsRules) { navigator.show(Tab.Cards) }
    CardTab("回饋規則", showsRules) { navigator.open(Route.Rules()) }
}

@Composable
private fun CardTab(title: String, selected: Boolean, onClick: () -> Unit) = Row(
    Modifier.heightIn(min = 44.dp).underlined(selected).onPress(!selected, action = onClick),
    verticalAlignment = Alignment.CenterVertically,
) {
    Text(title, color = if (selected) Kiiro.colors.ink else Kiiro.colors.muted, weight = if (selected) Typography.Bold else null)
}

@Composable
private fun CardFilter(cards: List<Card>, view: CardView, onChange: (CardView) -> Unit) = Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
    val banks = listOf(Option("", "全部銀行")) + cards.associate { it.bankName to it.bankCode }.map { (name, code) -> Option(name, name) { BankLogo(code) } }
    Row(Modifier.fillMaxWidth(), Arrangement.spacedBy(16.dp)) {
        SelectInput("銀行", banks, view.bank, { onChange(view.copy(bank = it)) }, Modifier.weight(1f))
        SelectInput(
            "到期日",
            ExpiryFilter.entries.map { Option(it, it.title) },
            view.expiry,
            { onChange(view.copy(expiry = it)) },
            Modifier.weight(1f),
        )
    }
    Row(Modifier.fillMaxWidth(), Arrangement.spacedBy(16.dp)) {
        SelectInput("排序", CardOrder.entries.map { Option(it, it.title) }, view.order, { onChange(view.copy(order = it)) }, Modifier.weight(1f))
        Spacer(Modifier.weight(1f))
    }
}
