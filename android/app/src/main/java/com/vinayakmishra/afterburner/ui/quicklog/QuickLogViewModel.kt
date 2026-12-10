package com.vinayakmishra.afterburner.ui.quicklog

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.vinayakmishra.afterburner.core.model.SportRow
import com.vinayakmishra.afterburner.data.QuickLogRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import java.time.LocalDate
import java.time.format.DateTimeFormatter

data class QuickLogState(
    val date: String = LocalDate.now().format(DateTimeFormatter.ISO_LOCAL_DATE),
    val wakeTime: String = "",
    val sleepTime: String = "",
    val blockerCode: String? = null,
    val blockerNote: String = "",
    val weightKg: String = "",
    val sport: String? = null,
    val distanceKm: String = "",
    val durationMin: String = "",
    val activityNotes: String = "",
    val sports: List<SportRow> = emptyList(),
    val isSaving: Boolean = false,
    val isLoading: Boolean = true,
    val pendingCount: Int = 0,
    val saveResult: SaveResult? = null,
)

sealed interface SaveResult {
    data object Success : SaveResult
    data class Error(val message: String) : SaveResult
    data class Queued(val pending: Int) : SaveResult
}

class QuickLogViewModel(app: Application) : AndroidViewModel(app) {

    private val repo = QuickLogRepository(app)

    private val _state = MutableStateFlow(QuickLogState())
    val state: StateFlow<QuickLogState> = _state.asStateFlow()

    init {
        load()
    }

    fun load() {
        viewModelScope.launch {
            _state.value = _state.value.copy(isLoading = true)
            try {
                val date = _state.value.date
                val sports = repo.loadSports()
                val day = repo.loadDay(date)
                val weight = repo.loadWeight(date)

                val flushed = repo.flushQueue()

                _state.value = _state.value.copy(
                    sports = sports.sortedBy { it.position },
                    wakeTime = day?.wakeTime ?: "",
                    sleepTime = day?.sleepTime ?: "",
                    blockerCode = day?.blockerCode,
                    blockerNote = day?.blockerNote ?: "",
                    weightKg = weight?.weightKg?.let {
                        if (it == it.toLong().toDouble()) it.toLong().toString()
                        else it.toString()
                    } ?: "",
                    pendingCount = repo.pendingCount(),
                    isLoading = false,
                )
            } catch (e: Exception) {
                _state.value = _state.value.copy(
                    isLoading = false,
                    pendingCount = repo.pendingCount(),
                    saveResult = SaveResult.Error(e.message ?: "Failed to load"),
                )
            }
        }
    }

    fun updateWakeTime(v: String) { _state.value = _state.value.copy(wakeTime = v) }
    fun updateSleepTime(v: String) { _state.value = _state.value.copy(sleepTime = v) }
    fun updateBlockerCode(v: String?) { _state.value = _state.value.copy(blockerCode = v) }
    fun updateBlockerNote(v: String) { _state.value = _state.value.copy(blockerNote = v) }
    fun updateWeightKg(v: String) { _state.value = _state.value.copy(weightKg = v) }
    fun updateSport(v: String?) { _state.value = _state.value.copy(sport = v) }
    fun updateDistanceKm(v: String) { _state.value = _state.value.copy(distanceKm = v) }
    fun updateDurationMin(v: String) { _state.value = _state.value.copy(durationMin = v) }
    fun updateActivityNotes(v: String) { _state.value = _state.value.copy(activityNotes = v) }
    fun clearResult() { _state.value = _state.value.copy(saveResult = null) }

    fun save() {
        viewModelScope.launch {
            val s = _state.value
            _state.value = s.copy(isSaving = true, saveResult = null)
            try {
                repo.saveDay(
                    date = s.date,
                    wakeTime = s.wakeTime.ifBlank { null },
                    sleepTime = s.sleepTime.ifBlank { null },
                    blockerCode = s.blockerCode,
                    blockerNote = s.blockerNote.ifBlank { null },
                )

                val weight = s.weightKg.toDoubleOrNull()
                if (weight != null || s.weightKg.isBlank()) {
                    repo.saveWeight(s.date, if (weight == 0.0) null else weight)
                }

                if (s.sport != null) {
                    val sportRow = s.sports.firstOrNull { it.slug == s.sport }
                    val distKm = s.distanceKm.toDoubleOrNull()
                    val distM = if (distKm != null && distKm > 0 && sportRow?.hasDistance == true) {
                        distKm * 1000.0
                    } else null
                    val durMin = s.durationMin.toDoubleOrNull()
                    val durS = if (durMin != null && durMin > 0) (durMin * 60).toInt() else null

                    repo.saveActivity(
                        date = s.date,
                        sport = s.sport,
                        distanceM = distM,
                        durationS = durS,
                        notes = s.activityNotes.ifBlank { null },
                    )
                }

                val pending = repo.pendingCount()
                _state.value = _state.value.copy(
                    isSaving = false,
                    pendingCount = pending,
                    saveResult = if (pending > 0) SaveResult.Queued(pending) else SaveResult.Success,
                    sport = null,
                    distanceKm = "",
                    durationMin = "",
                    activityNotes = "",
                )
            } catch (e: Exception) {
                _state.value = _state.value.copy(
                    isSaving = false,
                    pendingCount = repo.pendingCount(),
                    saveResult = SaveResult.Error(e.message ?: "Save failed"),
                )
            }
        }
    }
}
