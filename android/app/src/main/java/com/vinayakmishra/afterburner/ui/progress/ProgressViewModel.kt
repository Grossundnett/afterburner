package com.vinayakmishra.afterburner.ui.progress

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.vinayakmishra.afterburner.core.model.PanelData
import com.vinayakmishra.afterburner.data.PanelRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

data class ProgressState(
    val panel: PanelData? = null,
    val isLoading: Boolean = true,
    val error: String? = null,
)

class ProgressViewModel : ViewModel() {

    private val repo = PanelRepository()

    private val _state = MutableStateFlow(ProgressState())
    val state: StateFlow<ProgressState> = _state.asStateFlow()

    init { load() }

    fun load() {
        viewModelScope.launch {
            _state.value = _state.value.copy(isLoading = true, error = null)
            try {
                val panel = repo.getPanel()
                _state.value = ProgressState(panel = panel, isLoading = false)
            } catch (e: Exception) {
                _state.value = ProgressState(isLoading = false, error = e.message ?: "Failed to load")
            }
        }
    }
}
