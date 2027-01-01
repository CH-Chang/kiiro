package app.kiiro.screens.channels

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kiiro.data.model.Channel
import app.kiiro.data.repository.Book
import app.kiiro.design.Button
import app.kiiro.design.ButtonKind
import app.kiiro.design.DividedColumn
import app.kiiro.design.EmptyState
import app.kiiro.design.FormSheet
import app.kiiro.design.IconButton
import app.kiiro.design.Icons
import app.kiiro.design.Kiiro
import app.kiiro.design.Page
import app.kiiro.design.Sheet
import app.kiiro.design.Text
import app.kiiro.design.TextInput
import app.kiiro.design.formatAmount
import app.kiiro.design.onPress
import app.kiiro.domain.includeSubcategories
import app.kiiro.domain.rulesForChannel
import app.kiiro.domain.todayInTaipei
import app.kiiro.screens.common.QueryView
import app.kiiro.screens.common.regionNames
import app.kiiro.screens.navigation.Navigator
import app.kiiro.screens.navigation.Route
import app.kiiro.screens.rules.describeCap
import app.kiiro.screens.rules.describeRule

private sealed interface OpenDialog {
    data object Categories : OpenDialog
    data class Edit(val channel: Channel?) : OpenDialog
    data class Delete(val channel: Channel) : OpenDialog
    data class Rewards(val channel: Channel) : OpenDialog
}

@Composable
fun ChannelsScreen(navigator: Navigator, model: ChannelsViewModel = hiltViewModel()) {
    val query by model.book.collectAsStateWithLifecycle()
    var search by rememberSaveable { mutableStateOf("") }
    var dialog by remember { mutableStateOf<OpenDialog?>(null) }
    val close = { dialog = null }
    Page(
        "通路",
        actions = {
            Button("管理類別", { dialog = OpenDialog.Categories })
            Button("新增通路", { dialog = OpenDialog.Edit(null) }, kind = ButtonKind.Primary, icon = Icons.icon_plus)
        },
    ) {
        QueryView(query, onRetry = model::refresh) { book ->
            if (book.channels.isEmpty()) {
                EmptyState("加入常去的店家,就能比較刷哪張卡回饋最高。")
            } else {
                TextInput("搜尋通路", search, { search = it })
                ChannelGroups(book, search) { channels -> DividedColumn(channels) { ChannelRow(it) { target -> dialog = target } } }
            }
            when (val current = dialog) {
                is OpenDialog.Categories -> CategoriesDialog(book.categories, model, close)
                is OpenDialog.Edit -> ChannelDialog(current.channel, book.categories, close, model) { close() }
                is OpenDialog.Rewards -> RewardsDialog(current.channel, book, navigator, close)
                is OpenDialog.Delete -> FormSheet(
                    "刪除「${current.channel.name}」",
                    "刪除",
                    { model.delete(current.channel.id, close) },
                    close,
                    model.removing.busy,
                    error = model.removing.error,
                    danger = true,
                ) {
                    Text("只適用於這個通路的回饋規則會一併刪除。已記錄的支出不受影響。")
                }
                null -> Unit
            }
        }
    }
}

@Composable
private fun ChannelRow(channel: Channel, onOpen: (OpenDialog) -> Unit) = Row(verticalAlignment = Alignment.CenterVertically) {
    Row(
        Modifier.weight(1f).onPress { onOpen(OpenDialog.Rewards(channel)) }.padding(vertical = 13.dp),
        horizontalArrangement = Arrangement.spacedBy(8.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text(channel.name, maxLines = 1)
        channel.region?.let { Text(regionNames.getValue(it), style = Kiiro.type.xs, color = Kiiro.colors.muted) }
    }
    IconButton(Icons.icon_pencil, "編輯 ${channel.name}", { onOpen(OpenDialog.Edit(channel)) }, iconSize = 16.dp)
    IconButton(Icons.icon_trash_2, "刪除 ${channel.name}", { onOpen(OpenDialog.Delete(channel)) }, iconSize = 16.dp)
}

@Composable
private fun RewardsDialog(channel: Channel, book: Book, navigator: Navigator, onClose: () -> Unit) {
    val offers = remember(channel, book) {
        val today = todayInTaipei()
        book.ownedCards.flatMap { card ->
            val applicable = card.rewards.includeSubcategories(book.categoryLinks)
                .rulesForChannel(channel.id, channel.categoryId, today).mapTo(mutableSetOf()) { it.id }
            card.rules.filter { it.id in applicable }.map { card to it }
        }.sortedByDescending { (_, rule) -> rule.rate * rule.unitValue }
    }
    Sheet("${channel.name} 可用的回饋", onClose) {
        if (offers.isEmpty()) EmptyState("目前沒有適用這裡的回饋規則")
        DividedColumn(offers) { (card, rule) ->
            Row(
                Modifier
                    .onPress {
                        onClose()
                        navigator.open(Route.Cards(card.id))
                    }
                    .padding(vertical = 12.dp),
                horizontalArrangement = Arrangement.spacedBy(16.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text("${formatAmount(rule.rate)}%", Modifier.width(64.dp), Kiiro.type.figure(Kiiro.type.xl))
                Column {
                    val cap = card.caps.find { it.id == rule.capId }
                    val details = listOfNotNull(rule.name, describeRule(rule, book), cap?.let { describeCap(it, rule.unit) })
                    Text(card.label, weight = FontWeight.Medium)
                    Text(details.joinToString(" · "), style = Kiiro.type.sm, color = Kiiro.colors.muted)
                }
            }
        }
    }
}
