package app.kiiro.screens.calendar

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.hilt.lifecycle.viewmodel.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.kiiro.data.model.User
import app.kiiro.design.Button
import app.kiiro.design.ButtonKind
import app.kiiro.design.DividedColumn
import app.kiiro.design.FlapAmount
import app.kiiro.design.IconButton
import app.kiiro.design.Icons
import app.kiiro.design.Kiiro
import app.kiiro.design.Page
import app.kiiro.design.Panel
import app.kiiro.design.Text
import app.kiiro.design.formatAmount
import app.kiiro.design.formatDay
import app.kiiro.design.monthTitle
import app.kiiro.design.shiftMonth
import app.kiiro.domain.monthKey
import app.kiiro.domain.todayInTaipei
import app.kiiro.screens.cards.ExpiryNotice
import app.kiiro.screens.common.EntryRow
import app.kiiro.screens.common.QueryView
import app.kiiro.screens.common.ShareBar
import app.kiiro.screens.common.title
import app.kiiro.screens.navigation.Navigator
import app.kiiro.screens.navigation.Route
import app.kiiro.screens.registration.RegistrationNotice

@Composable
fun CalendarScreen(user: User, navigator: Navigator, model: CalendarViewModel = hiltViewModel()) {
    val selected by model.selected.collectAsStateWithLifecycle()
    val summary by model.summary.collectAsStateWithLifecycle()
    val month = monthKey(selected)
    Page(
        title = monthTitle(month),
        actions = {
            IconButton(Icons.icon_chevron_left, "上個月", { model.showMonth(shiftMonth(month, -1)) })
            Button("今天", { model.select(todayInTaipei()) })
            IconButton(Icons.icon_chevron_right, "下個月", { model.showMonth(shiftMonth(month, 1)) })
        },
    ) {
        ExpiryNotice(navigator)
        RegistrationNotice()
        QueryView(summary, onRetry = model::refresh) { MonthView(it, selected, user, navigator, model::select) }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun MonthView(summary: MonthSummary, selected: String, user: User, navigator: Navigator, onSelect: (String) -> Unit) =
    Column(verticalArrangement = Arrangement.spacedBy(24.dp)) {
        FlowRow(horizontalArrangement = Arrangement.spacedBy(40.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Figure("實付", summary.net)
            if (summary.showsRewards) Figure("省下", summary.reward)
            Figure("筆數", summary.entries.size.toDouble())
        }
        key(summary.month) { MonthSkyline(summary, selected, onSelect) }
        DayPanel(summary.days[selected], selected, user, navigator)
        ChannelsPanel(summary.channels, navigator)
    }

@Composable
private fun Figure(label: String, value: Double) = Column {
    Text(label, style = Kiiro.type.xs, color = Kiiro.colors.muted)
    FlapAmount(value)
}

@Composable
private fun DayPanel(day: DayTotal?, date: String, user: User, navigator: Navigator) =
    Panel(formatDay(date), action = { Button("記這天", { navigator.open(Route.Record(date = date)) }) }) {
        if (day == null) {
            Text("這天沒有支出", Modifier.padding(vertical = 16.dp), color = Kiiro.colors.muted)
            return@Panel
        }
        key(date) {
            DividedColumn(day.entries) { entry ->
                EntryRow(entry) {
                    if (entry.userId == user.id) {
                        IconButton(Icons.icon_pencil, "編輯 ${entry.title}", { navigator.open(Route.Record(id = entry.id)) }, iconSize = 16.dp)
                    }
                }
            }
        }
    }

@Composable
private fun ChannelsPanel(channels: List<Pair<String, Double>>, navigator: Navigator) =
    Panel("花在哪裡", action = { Button("看報表", { navigator.open(Route.Report) }, kind = ButtonKind.Quiet) }) {
        if (channels.isEmpty()) {
            Text("這個月還沒有支出", Modifier.padding(vertical = 12.dp), color = Kiiro.colors.muted)
            return@Panel
        }
        DividedColumn(channels) { (name, amount) ->
            Column(Modifier.padding(vertical = 8.dp), Arrangement.spacedBy(4.dp)) {
                Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    Text(name, Modifier.weight(1f), Kiiro.type.sm, maxLines = 1)
                    Text(formatAmount(amount), style = Kiiro.type.figure(Kiiro.type.base))
                }
                ShareBar(amount / channels[0].second)
            }
        }
    }
