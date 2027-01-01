package app.kiiro.data.nearby

import app.kiiro.data.KiiroException
import app.kiiro.data.api.Gateway
import app.kiiro.data.model.Channel
import app.kiiro.data.model.Entry
import app.kiiro.data.repository.LedgerBook
import app.kiiro.data.repository.TransactionRepository
import app.kiiro.data.session.DataSource
import app.kiiro.data.session.Session
import app.kiiro.data.session.SessionRepository
import app.kiiro.data.settings.SettingsStore
import app.kiiro.data.settings.Visit
import app.kiiro.domain.DateRange
import app.kiiro.domain.addDays
import app.kiiro.domain.todayInTaipei
import javax.inject.Inject
import javax.inject.Singleton
import kotlin.math.roundToInt
import kotlin.time.Clock
import kotlin.time.Duration.Companion.minutes
import kotlin.time.Duration.Companion.seconds
import kotlin.time.Instant
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.channelFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.filterNotNull
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.flatMapLatest
import kotlinx.coroutines.flow.flowOf
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.mapLatest
import kotlinx.coroutines.flow.mapNotNull
import kotlinx.coroutines.flow.transformLatest
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.serialization.Serializable

private const val HISTORY_DAYS = 56
private const val WORST_ACCURACY = 200.0
private const val REMEMBERED_VISITS = 200
private val positionLifetime = 60.seconds
private val placesLifetime = 15.minutes

data class NearbySuggestion(
    val channelId: String,
    val channelName: String,
    val note: String,
    val amount: Double?,
    val cardId: String?,
    val paymentToolId: String?,
    val fromGoogle: Boolean,
)

@Serializable
private data class Area(val latitude: Double, val longitude: Double)

@Serializable
private data class PlaceNames(val names: List<String>)

private data class Fix(val position: Position, val at: Instant)
private data class Places(val names: List<String>, val at: Instant)
private data class Surroundings(val position: Position?, val places: List<String>)
private data class Scene(
    val position: Position?,
    val visits: List<Visit>,
    val session: Session.SignedIn?,
    val ledgerId: String?,
    val channels: List<Channel>,
)

private fun Position.toArea() = Area((latitude * 1000).roundToInt() / 1000.0, (longitude * 1000).roundToInt() / 1000.0)

@OptIn(ExperimentalCoroutinesApi::class)
@Singleton
class NearbyRepository @Inject constructor(
    private val gateway: Gateway,
    private val locations: LocationReader,
    private val settings: SettingsStore,
    private val transactions: TransactionRepository,
    private val scope: CoroutineScope,
    sessions: SessionRepository,
    ledgerBook: LedgerBook,
) {
    private val fix = MutableStateFlow<Fix?>(null)
    private val locating = Mutex()
    private val looking = Mutex()
    private val places = mutableMapOf<Area, Places>()

    private val session = sessions.session.map { it as? Session.SignedIn }.distinctUntilChanged()
    private val visits = settings.settings.map { it.preferences.visits }.distinctUntilChanged()
    private val position: Flow<Position?> = settings.settings.map { it.preferences.locationEnabled }.distinctUntilChanged()
        .flatMapLatest { enabled ->
            if (!enabled) {
                flowOf(null)
            } else {
                channelFlow<Position?> {
                    launch { refresh() }
                    fix.collect { send(it?.position) }
                }
            }
        }.distinctUntilChanged()

    val nearby: Flow<NearbyChannels> = combine(
        combine(position, session, ::Pair).transformLatest { (position, session) ->
            emit(Surroundings(position, emptyList()))
            if (position != null && session?.source == DataSource.Server) emit(Surroundings(position, placesAround(position)))
        },
        visits,
        ledgerBook.book.mapNotNull { it.data?.channels }.distinctUntilChanged(),
    ) { (position, names), visits, channels ->
        val visited = position?.let { findVisitedChannels(it, visits, channels, leastVisits = 1) }.orEmpty()
        val listed = findChannelsByPlace(names, channels)
        NearbyChannels((visited + listed).distinct(), listed.isNotEmpty())
    }.distinctUntilChanged()

    val suggestion: Flow<NearbySuggestion?> = combine(
        position,
        visits,
        session,
        ledgerBook.book.map { it.data }.filterNotNull(),
    ) { position, visits, session, book ->
        Scene(position, visits, session, book.ledger?.id, book.channels)
    }.distinctUntilChanged().flatMapLatest { scene ->
        if (scene.position == null || scene.session == null || scene.ledgerId == null) {
            flowOf(null)
        } else {
            val today = todayInTaipei()
            transactions.entries(scene.ledgerId, DateRange(addDays(today, -HISTORY_DAYS), today))
                .mapNotNull { it.data }
                .distinctUntilChanged()
                .mapLatest { entries ->
                    val mine = entries.filter { it.userId == scene.session.user.id }
                    val recorded = mine.filter { it.date == today }.map { it.channelName }.toSet()
                    suggest(scene, mine.latestByChannel(), scene.channels.filter { it.name !in recorded })
                }
        }
    }

    suspend fun setEnabled(enabled: Boolean) {
        fix.value = if (enabled) Fix(locations.read(), Clock.System.now()) else null
        settings.updatePreferences { it.copy(locationEnabled = enabled, visits = if (enabled) it.visits else emptyList()) }
    }

    suspend fun clearVisits() = settings.updatePreferences { it.copy(visits = emptyList()) }

    fun rememberVisit(channelId: String) {
        scope.launch {
            if (!settings.settings.first().preferences.locationEnabled) return@launch
            val position = readOrNull() ?: return@launch
            if (position.accuracy > WORST_ACCURACY) return@launch
            val visit = Visit(channelId, position.latitude, position.longitude, Clock.System.now().toEpochMilliseconds())
            settings.updatePreferences { saved ->
                if (saved.locationEnabled) saved.copy(visits = (listOf(visit) + saved.visits).take(REMEMBERED_VISITS)) else saved
            }
        }
    }

    private suspend fun refresh() = locating.withLock {
        val now = Clock.System.now()
        val known = fix.value
        if (known != null && now - known.at < positionLifetime) return@withLock
        val position = readOrNull() ?: return@withLock
        fix.value = Fix(position, now)
    }

    private suspend fun readOrNull(): Position? = try {
        locations.read()
    } catch (_: KiiroException) {
        null
    }

    private suspend fun suggest(scene: Scene, latest: Map<String, String>, candidates: List<Channel>): NearbySuggestion? {
        val position = scene.position ?: return null
        val visited = findVisitedChannels(position, scene.visits, candidates).firstOrNull()
        val asksGoogle = visited == null && scene.session?.source == DataSource.Server && candidates.isNotEmpty()
        val channel = visited
            ?: findChannelsByPlace(if (asksGoogle) placesAround(position) else emptyList(), candidates).firstOrNull()
            ?: return null
        val purchase = try {
            latest[channel.name]?.let { transactions.get(it) }
        } catch (_: KiiroException) {
            return null
        }
        return NearbySuggestion(
            channelId = channel.id,
            channelName = channel.name,
            note = purchase?.note.orEmpty(),
            amount = purchase?.amount,
            cardId = purchase?.cardId,
            paymentToolId = purchase?.paymentToolId,
            fromGoogle = asksGoogle,
        )
    }

    private suspend fun placesAround(position: Position): List<String> = looking.withLock {
        val area = position.toArea()
        val now = Clock.System.now()
        places.entries.removeAll { now - it.value.at >= placesLifetime }
        places[area]?.let { return@withLock it.names }
        try {
            val names = gateway.fetch<PlaceNames>("places/nearby", gateway.element(area).toString()).names
            places[area] = Places(names, now)
            names
        } catch (_: KiiroException) {
            emptyList()
        }
    }
}

private fun List<Entry>.latestByChannel(): Map<String, String> =
    groupBy { it.channelName }.mapValues { (_, entries) -> entries.maxBy { it.date }.id }
