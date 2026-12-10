package com.vinayakmishra.afterburner.core.model

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

@Serializable
data class PanelData(
    val streaks: Streaks = Streaks(),
    @SerialName("week_comparison") val weekComparison: WeekComparison = WeekComparison(),
    val weight: WeightData = WeightData(),
    val sleep: SleepData = SleepData(),
    val blockers: BlockerData = BlockerData(),
    val running: RunningData = RunningData(),
    @SerialName("target_race") val targetRace: TargetRace = TargetRace(),
    val readiness: ReadinessData? = null,
)

@Serializable
data class Streaks(
    @SerialName("current_streak") val currentStreak: Int = 0,
    @SerialName("longest_streak") val longestStreak: Int = 0,
)

@Serializable
data class WeekComparison(
    @SerialName("this_week") val thisWeek: WeekStats = WeekStats(),
    @SerialName("last_week") val lastWeek: WeekStats = WeekStats(),
)

@Serializable
data class WeekStats(
    val sessions: Int = 0,
    @SerialName("km_run") val kmRun: Double = 0.0,
    @SerialName("total_km") val totalKm: Double = 0.0,
    @SerialName("avg_wake_h") val avgWakeH: Double? = null,
    @SerialName("avg_sleep_duration_h") val avgSleepDurationH: Double? = null,
)

@Serializable
data class WeightData(
    @SerialName("has_data") val hasData: Boolean = false,
    val latest: Double? = null,
    val change: Double? = null,
    @SerialName("goal_kg") val goalKg: Double? = null,
    @SerialName("goal_min_kg") val goalMinKg: Double? = null,
    @SerialName("goal_max_kg") val goalMaxKg: Double? = null,
    @SerialName("at_goal") val atGoal: Boolean? = null,
    @SerialName("projected_date") val projectedDate: String? = null,
)

@Serializable
data class SleepData(
    @SerialName("has_data") val hasData: Boolean = false,
    @SerialName("avg_duration_h") val avgDurationH: Double? = null,
    @SerialName("avg_wake_h") val avgWakeH: Double? = null,
)

@Serializable
data class BlockerData(
    @SerialName("has_data") val hasData: Boolean = false,
    @SerialName("blocked_days") val blockedDays: Int = 0,
)

@Serializable
data class RunningData(
    @SerialName("has_data") val hasData: Boolean = false,
    @SerialName("recent_avg_pace") val recentAvgPace: Double? = null,
    @SerialName("prior_avg_pace") val priorAvgPace: Double? = null,
)

@Serializable
data class TargetRace(
    @SerialName("has_target") val hasTarget: Boolean = false,
    val name: String? = null,
    val sport: String? = null,
    val distance: String? = null,
    val date: String? = null,
    @SerialName("days_away") val daysAway: Int? = null,
)

@Serializable
data class ReadinessData(
    @SerialName("has_target") val hasTarget: Boolean = false,
    val overall: Int? = null,
    val verdict: String? = null,
    @SerialName("verdict_text") val verdictText: String? = null,
    @SerialName("needs_distances") val needsDistances: Boolean = false,
)
