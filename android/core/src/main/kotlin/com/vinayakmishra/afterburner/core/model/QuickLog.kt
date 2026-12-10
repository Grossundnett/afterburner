package com.vinayakmishra.afterburner.core.model

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

@Serializable
data class DayRow(
    val id: String? = null,
    @SerialName("user_id") val userId: String,
    val date: String,
    @SerialName("wake_time") val wakeTime: String? = null,
    @SerialName("sleep_time") val sleepTime: String? = null,
    @SerialName("blocker_code") val blockerCode: String? = null,
    @SerialName("blocker_note") val blockerNote: String? = null,
    val notes: String? = null,
)

@Serializable
data class BodyMetricRow(
    val id: String? = null,
    @SerialName("user_id") val userId: String,
    val date: String,
    @SerialName("weight_kg") val weightKg: Double? = null,
)

@Serializable
data class ActivityRow(
    val id: String? = null,
    @SerialName("user_id") val userId: String,
    val date: String,
    val sport: String,
    @SerialName("distance_m") val distanceM: Double? = null,
    @SerialName("duration_s") val durationS: Int? = null,
    @SerialName("avg_pace_s_per_km") val avgPaceSPerKm: Double? = null,
    val notes: String? = null,
    val source: String = "app",
)

@Serializable
data class SportRow(
    val slug: String,
    val label: String,
    @SerialName("has_distance") val hasDistance: Boolean,
    val position: Int,
)

object BlockerCodes {
    val entries = listOf(
        "work_ran_late" to "Work ran late",
        "slept_late" to "Slept late",
        "woke_late" to "Woke late",
        "unwell" to "Unwell",
        "rain" to "Rain",
        "travel" to "Travel",
        "itf_event" to "ITF event",
        "social" to "Social",
        "scrolling" to "Scrolling",
        "no_energy" to "No energy",
        "gym_crowded" to "Gym crowded",
        "other" to "Other",
    )

    fun labelFor(code: String): String =
        entries.firstOrNull { it.first == code }?.second ?: code
}
