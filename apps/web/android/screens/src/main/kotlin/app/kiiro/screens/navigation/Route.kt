package app.kiiro.screens.navigation

import androidx.navigation3.runtime.NavBackStack
import androidx.navigation3.runtime.NavKey
import kotlinx.serialization.Serializable

@Serializable
sealed interface Route : NavKey {
    val tab: Tab?

    @Serializable
    data object Calendar : Route {
        override val tab get() = Tab.Calendar
    }

    @Serializable
    data class Cards(val cardId: String? = null) : Route {
        override val tab get() = Tab.Cards
    }

    @Serializable
    data class Rules(val cardId: String? = null) : Route {
        override val tab get() = Tab.Cards
    }

    @Serializable
    data object Ledgers : Route {
        override val tab get() = Tab.Ledgers
    }

    @Serializable
    data object Report : Route {
        override val tab get() = Tab.Ledgers
    }

    @Serializable
    data object Channels : Route {
        override val tab get() = Tab.Channels
    }

    @Serializable
    data object Settings : Route {
        override val tab get() = Tab.Settings
    }

    @Serializable
    data class SettingsDetail(val section: SettingsSection) : Route {
        override val tab get() = Tab.Settings
    }

    @Serializable
    data class Record(
        val id: String? = null,
        val date: String? = null,
        val amount: Double? = null,
        val note: String? = null,
        val cardId: String? = null,
        val channelId: String? = null,
        val paymentToolId: String? = null,
        val usesBalance: Boolean = false,
    ) : Route {
        override val tab get() = null
    }
}

enum class SettingsSection { Account, Security, Recording, Notifications, Appearance, About }

enum class Tab(val title: String, val route: Route) {
    Calendar("日曆", Route.Calendar),
    Cards("卡片", Route.Cards()),
    Ledgers("帳本", Route.Ledgers),
    Channels("通路", Route.Channels),
    Settings("設定", Route.Settings),
}

private val Route.depth get() = (tab?.ordinal ?: Tab.entries.size) * 10 + if (this is Route.Report || this is Route.Rules || this is Route.SettingsDetail) 1 else 0

class Navigator(val stack: NavBackStack<NavKey>) {
    val current get() = stack.last() as Route

    var isForward = true
        private set

    fun open(route: Route) = move(route) { stack.add(route) }

    fun show(tab: Tab) = move(tab.route) { reset(tab.route) }

    fun finishRecording() = move(Route.Calendar) { reset(Route.Calendar) }

    fun back() {
        if (stack.size < 2) return
        isForward = false
        stack.removeAt(stack.lastIndex)
    }

    private fun move(route: Route, change: () -> Unit) {
        if (route == current) return
        isForward = route.depth >= current.depth
        change()
    }

    private fun reset(route: Route) {
        if (route != Route.Calendar) stack.add(route)
        if (stack.first() != Route.Calendar) stack.add(0, Route.Calendar)
        stack.subList(1, if (route == Route.Calendar) stack.size else stack.lastIndex).clear()
    }
}
