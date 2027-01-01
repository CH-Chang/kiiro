package app.kiiro.screens

import androidx.lifecycle.viewModelScope
import app.kiiro.data.session.Session
import app.kiiro.data.session.SessionRepository
import app.kiiro.data.settings.SettingsStore
import app.kiiro.screens.common.ActionViewModel
import dagger.hilt.android.lifecycle.HiltViewModel
import javax.inject.Inject
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

@HiltViewModel
class AppViewModel @Inject constructor(private val sessions: SessionRepository, settings: SettingsStore) : ActionViewModel() {
    val session = sessions.session
    val settings = settings.settings.stateIn(viewModelScope, SharingStarted.Eagerly, null)

    val leaving = action()

    init {
        if (session.value is Session.Restoring) restore()
    }

    fun restore() {
        viewModelScope.launch { sessions.restore() }
    }

    fun changeConnection() = leaving.run<Unit> { sessions.changeConnection() }
}
