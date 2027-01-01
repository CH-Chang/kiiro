package app.kiiro.screens.security

import android.os.SystemClock
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.fragment.app.FragmentActivity
import androidx.lifecycle.viewModelScope
import app.kiiro.data.repository.CardSecretRepository
import app.kiiro.data.session.SessionRepository
import app.kiiro.data.settings.AppLock
import app.kiiro.data.settings.AppLockStore
import app.kiiro.data.settings.WebAppLock
import app.kiiro.screens.common.ActionViewModel
import dagger.hilt.android.lifecycle.HiltViewModel
import javax.inject.Inject
import kotlinx.coroutines.launch

private const val GRACE_TIME = 60_000L

@HiltViewModel
class AppLockViewModel @Inject constructor(
    private val store: AppLockStore,
    private val web: WebAppLock,
    private val sessions: SessionRepository,
    private val secrets: CardSecretRepository,
) : ActionViewModel() {
    val lock = store.lock
    val unlocking = action()
    val leaving = action()
    val switching = action()

    var locked by mutableStateOf(false)
        private set
    var opened by mutableStateOf(false)
        private set
    var isScreenLockMissing by mutableStateOf(false)
        private set
    private var hiddenAt: Long? = null

    init {
        viewModelScope.launch {
            val current = store.lock.value ?: web.read().also(store::save)
            locked = current.enabled
            opened = !current.enabled
        }
    }

    fun hide() {
        hiddenAt = SystemClock.elapsedRealtime()
    }

    fun show() {
        val since = hiddenAt ?: return
        hiddenAt = null
        if (lock.value?.enabled == true && SystemClock.elapsedRealtime() - since >= GRACE_TIME) locked = true
    }

    fun unlock(activity: FragmentActivity) {
        isScreenLockMissing = false
        unlocking.run<Unit>({ open() }) {
            try {
                authenticate(activity)
            } catch (error: ScreenLockMissingException) {
                isScreenLockMissing = true
                throw error
            }
        }
    }

    fun leave() = leaving.run<Unit>({ open() }) {
        secrets.clear()
        sessions.changeConnection()
        change { it.copy(enabled = false) }
    }

    fun setEnabled(enabled: Boolean, activity: FragmentActivity) = switching.run<Unit> {
        authenticate(activity)
        change { it.copy(enabled = enabled) }
    }

    fun setAllowScreenshots(allowed: Boolean) = change { it.copy(allowScreenshots = allowed) }

    private fun open() {
        locked = false
        opened = true
    }

    private fun change(edit: (AppLock) -> AppLock) = store.save(edit(store.lock.value ?: AppLock()))
}
