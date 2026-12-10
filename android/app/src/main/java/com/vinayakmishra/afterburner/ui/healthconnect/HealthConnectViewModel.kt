package com.vinayakmishra.afterburner.ui.healthconnect

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.vinayakmishra.afterburner.data.HealthConnectDay
import com.vinayakmishra.afterburner.data.HealthConnectRepository
import com.vinayakmishra.afterburner.data.HealthConnectSeeder
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.launch
import java.time.LocalDate

data class HealthConnectState(
    val available: Boolean = false,
    val permissionsGranted: Boolean = false,
    val permissionsRequested: Boolean = false,
    val days: List<HealthConnectDay> = emptyList(),
    val isLoading: Boolean = true,
    val error: String? = null,
    val seeded: Boolean = false,
)

class HealthConnectViewModel(app: Application) : AndroidViewModel(app) {

    private val repo = HealthConnectRepository(app)
    private val _state = MutableStateFlow(HealthConnectState())
    val state: StateFlow<HealthConnectState> = _state

    init {
        checkAvailability()
    }

    private fun checkAvailability() {
        val available = repo.isAvailable()
        _state.value = _state.value.copy(available = available, isLoading = available)
        if (available) {
            viewModelScope.launch { checkPermissions() }
        } else {
            _state.value = _state.value.copy(isLoading = false)
        }
    }

    private suspend fun checkPermissions() {
        try {
            val granted = repo.hasAllPermissions()
            _state.value = _state.value.copy(permissionsGranted = granted, isLoading = false)
            if (granted) loadData()
        } catch (e: Exception) {
            _state.value = _state.value.copy(error = e.message, isLoading = false)
        }
    }

    fun onPermissionsResult(granted: Set<String>) {
        val allGranted = HealthConnectRepository.PERMISSIONS.all { it in granted }
        _state.value = _state.value.copy(
            permissionsGranted = allGranted,
            permissionsRequested = true,
        )
        if (allGranted) {
            viewModelScope.launch { loadData() }
        }
    }

    private suspend fun loadData() {
        _state.value = _state.value.copy(isLoading = true, error = null)
        try {
            val to = LocalDate.now()
            val from = to.minusDays(29)
            val days = repo.readDays(from, to)
            _state.value = _state.value.copy(days = days, isLoading = false)
        } catch (e: Exception) {
            _state.value = _state.value.copy(error = e.message, isLoading = false)
        }
    }

    fun seedTestData() {
        viewModelScope.launch {
            try {
                HealthConnectSeeder.seed(getApplication())
                _state.value = _state.value.copy(seeded = true)
                loadData()
            } catch (e: Exception) {
                _state.value = _state.value.copy(error = "Seed failed: ${e.message}")
            }
        }
    }

    fun refresh() {
        viewModelScope.launch { checkPermissions() }
    }
}
