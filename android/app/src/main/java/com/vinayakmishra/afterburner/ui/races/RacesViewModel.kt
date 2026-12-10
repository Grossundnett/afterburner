package com.vinayakmishra.afterburner.ui.races

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.vinayakmishra.afterburner.core.model.RaceRow
import com.vinayakmishra.afterburner.core.model.UpdateRow
import com.vinayakmishra.afterburner.core.model.UserRaceRow
import com.vinayakmishra.afterburner.data.RacesRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

data class RacesState(
    val tab: Int = 0,
    val races: List<RaceRow> = emptyList(),
    val userRaces: List<UserRaceRow> = emptyList(),
    val updates: List<UpdateRow> = emptyList(),
    val isLoading: Boolean = true,
    val error: String? = null,
)

class RacesViewModel : ViewModel() {

    private val repo = RacesRepository()

    private val _state = MutableStateFlow(RacesState())
    val state: StateFlow<RacesState> = _state.asStateFlow()

    init { load() }

    fun load() {
        viewModelScope.launch {
            _state.value = _state.value.copy(isLoading = true, error = null)
            try {
                val races = repo.getRaces()
                val userRaces = repo.getUserRaces()
                val updates = repo.getUpdates()
                _state.value = RacesState(
                    races = races,
                    userRaces = userRaces,
                    updates = updates,
                    isLoading = false,
                )
            } catch (e: Exception) {
                _state.value = _state.value.copy(
                    isLoading = false,
                    error = e.message ?: "Failed to load",
                )
            }
        }
    }

    fun setTab(tab: Int) {
        _state.value = _state.value.copy(tab = tab)
    }
}
