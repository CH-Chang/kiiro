package app.kiiro.data.nearby

import android.Manifest
import android.annotation.SuppressLint
import android.content.Context
import android.content.pm.PackageManager
import android.location.Location
import android.location.LocationManager
import android.os.Build
import android.os.CancellationSignal
import android.os.SystemClock
import androidx.core.content.ContextCompat
import androidx.core.location.LocationManagerCompat
import app.kiiro.data.KiiroException
import dagger.hilt.android.qualifiers.ApplicationContext
import javax.inject.Inject
import javax.inject.Singleton
import kotlin.coroutines.resume
import kotlin.time.Duration.Companion.nanoseconds
import kotlin.time.Duration.Companion.seconds
import kotlinx.coroutines.TimeoutCancellationException
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withTimeout

private val maxAge = 60.seconds
private val timeout = 10.seconds

class LocationDeniedException : KiiroException("沒有位置權限,請在系統設定中允許")

@Singleton
class LocationReader @Inject constructor(@ApplicationContext private val context: Context) {
    private val manager = checkNotNull(context.getSystemService(LocationManager::class.java))

    val isAllowed get() = isGranted(Manifest.permission.ACCESS_COARSE_LOCATION) || isPrecise

    private val isPrecise get() = isGranted(Manifest.permission.ACCESS_FINE_LOCATION)

    suspend fun read(): Position {
        if (!isAllowed) throw LocationDeniedException()
        val location = try {
            val providers = usableProviders()
            recent(providers) ?: withTimeout(timeout) { providers.firstNotNullOfOrNull { request(it) } }
        } catch (_: SecurityException) {
            throw LocationDeniedException()
        } catch (_: TimeoutCancellationException) {
            throw KiiroException("取得位置逾時,請再試一次")
        }
        return location?.toPosition() ?: throw KiiroException("目前無法取得位置")
    }

    private fun isGranted(permission: String) =
        ContextCompat.checkSelfPermission(context, permission) == PackageManager.PERMISSION_GRANTED

    private fun usableProviders(): List<String> {
        val known = manager.allProviders
        val candidates = buildList {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) add(LocationManager.FUSED_PROVIDER)
            add(LocationManager.NETWORK_PROVIDER)
            if (isPrecise) add(LocationManager.GPS_PROVIDER)
        }
        return candidates.filter { it in known && manager.isProviderEnabled(it) }
    }

    @SuppressLint("MissingPermission")
    private fun recent(providers: List<String>) = providers
        .mapNotNull { manager.getLastKnownLocation(it) }
        .filter { (SystemClock.elapsedRealtimeNanos() - it.elapsedRealtimeNanos).nanoseconds <= maxAge }
        .minByOrNull { it.accuracy }

    @SuppressLint("MissingPermission")
    private suspend fun request(provider: String): Location? = suspendCancellableCoroutine { continuation ->
        val cancellation = CancellationSignal()
        continuation.invokeOnCancellation { cancellation.cancel() }
        LocationManagerCompat.getCurrentLocation(manager, provider, cancellation, ContextCompat.getMainExecutor(context)) { location ->
            if (continuation.isActive) continuation.resume(location)
        }
    }
}

private fun Location.toPosition() = Position(latitude, longitude, accuracy.toDouble())
