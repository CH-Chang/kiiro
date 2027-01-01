package app.kiiro.screens.channels

import androidx.lifecycle.viewModelScope
import app.kiiro.data.model.CategoryInput
import app.kiiro.data.model.Channel
import app.kiiro.data.repository.ChannelRepository
import app.kiiro.data.repository.LedgerBook
import app.kiiro.domain.Region
import app.kiiro.screens.common.ActionViewModel
import dagger.hilt.android.lifecycle.HiltViewModel
import javax.inject.Inject
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.stateIn

@HiltViewModel
class ChannelsViewModel @Inject constructor(private val ledgerBook: LedgerBook, private val channels: ChannelRepository) : ActionViewModel() {
    val book = ledgerBook.book.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), null)
    val saving = action()
    val removing = action()

    fun refresh() = ledgerBook.refresh()

    fun save(channel: Channel?, name: String, categoryId: String, region: Region?, onSaved: (Channel) -> Unit) =
        saving.run(onSaved) { channels.save(name, categoryId, region, channel?.id) }

    fun delete(id: String, onDeleted: () -> Unit) = removing.run<Unit>({ onDeleted() }) { channels.delete(id) }

    fun saveCategory(input: CategoryInput, onSaved: () -> Unit) = saving.run({ onSaved() }) { channels.saveCategory(input) }

    fun deleteCategory(id: String) = removing.run<Unit> { channels.deleteCategory(id) }
}
