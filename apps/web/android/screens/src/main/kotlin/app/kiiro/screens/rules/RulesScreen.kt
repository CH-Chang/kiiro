package app.kiiro.screens.rules

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kiiro.data.model.Card
import app.kiiro.design.Button
import app.kiiro.design.ButtonKind
import app.kiiro.design.Divider
import app.kiiro.design.EmptyState
import app.kiiro.design.Icons
import app.kiiro.design.Kiiro
import app.kiiro.design.Page
import app.kiiro.design.Text
import app.kiiro.design.TextControl
import app.kiiro.design.Typography
import app.kiiro.design.onPress
import app.kiiro.domain.CardKind
import app.kiiro.domain.todayInTaipei
import app.kiiro.screens.cards.CardComparison
import app.kiiro.screens.cards.CardTabs
import app.kiiro.screens.cards.CardView
import app.kiiro.screens.cards.CardsViewModel
import app.kiiro.screens.cards.viewCards
import app.kiiro.screens.common.BankLogo
import app.kiiro.screens.common.QueryView
import app.kiiro.screens.login.sideMarked
import app.kiiro.screens.navigation.Navigator
import app.kiiro.screens.record.Badge

private const val SEARCH_FROM = 8

@Composable
fun RulesScreen(cardId: String?, navigator: Navigator, model: CardsViewModel = hiltViewModel()) {
    val query by model.book.collectAsStateWithLifecycle()
    var selectedId by rememberSaveable { mutableStateOf(cardId) }
    var adding by remember { mutableStateOf<CardKind?>(null) }
    Page(
        "回饋規則",
        actions = {
            Button("新增帳戶", { adding = CardKind.Account })
            Button("新增卡片", { adding = CardKind.Card }, kind = ButtonKind.Primary, icon = Icons.icon_plus)
        },
    ) {
        CardTabs(showsRules = true, navigator)
        QueryView(query, model::refresh) { book ->
            val cards = remember(book.cards) { viewCards(book.cards, emptyMap(), CardView(), todayInTaipei()) }
            val card = cards.find { it.id == selectedId } ?: cards.firstOrNull()
            if (card == null) {
                EmptyState("加入信用卡或支付帳戶並設定回饋規則,沒有的卡也可以加進來比較。")
            } else {
                Column(verticalArrangement = Arrangement.spacedBy(24.dp)) {
                    CardList(cards, card.id) { selectedId = it }
                    key(card.id) { CardRules(card, book, model) }
                    if (cards.size > 1) CardComparison(cards, book) { selectedId = it }
                }
            }
            adding?.let { kind ->
                AddCardDialog(kind, book.cards, model, { adding = null }) {
                    selectedId = it
                    adding = null
                }
            }
        }
    }
}

@Composable
private fun CardList(cards: List<Card>, selectedId: String, onSelect: (String) -> Unit) = Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
    var search by rememberSaveable { mutableStateOf("") }
    val keyword = search.trim().lowercase()
    val shown = cards.filter { keyword in it.label.lowercase() }
    val marksOwned = cards.any { it.owned } && cards.any { !it.owned }
    val list = rememberLazyListState()
    LaunchedEffect(selectedId) {
        val index = shown.indexOfFirst { it.id == selectedId }
        if (index >= 0 && list.layoutInfo.visibleItemsInfo.none { it.index == index }) list.animateScrollToItem(index)
    }
    if (cards.size >= SEARCH_FROM) {
        TextControl(search, { search = it }, label = "搜尋卡片", placeholder = "搜尋 ${cards.size} 張卡片或銀行")
    }
    Column {
        Divider()
        LazyColumn(Modifier.heightIn(max = 224.dp), list) {
            items(shown, key = { it.id }) { card ->
                val isSelected = card.id == selectedId
                Row(
                    Modifier.fillMaxWidth().heightIn(min = 44.dp).sideMarked(isSelected).onPress { onSelect(card.id) }.padding(horizontal = 12.dp),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    BankLogo(card.bankCode)
                    Text(card.name, Modifier.weight(1f), Kiiro.type.sm, weight = if (isSelected) Typography.Bold else null, maxLines = 1)
                    if (marksOwned && card.owned) Badge("我有")
                }
                Divider()
            }
        }
        if (shown.isEmpty()) Text("找不到符合的卡片", Modifier.padding(12.dp), Kiiro.type.sm, Kiiro.colors.muted)
    }
}
