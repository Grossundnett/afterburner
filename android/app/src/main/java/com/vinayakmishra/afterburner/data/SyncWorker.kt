package com.vinayakmishra.afterburner.data

import android.content.Context
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.records.ExerciseSessionRecord
import androidx.health.connect.client.records.SleepSessionRecord
import androidx.health.connect.client.records.WeightRecord
import androidx.health.connect.client.request.ReadRecordsRequest
import androidx.health.connect.client.time.TimeRangeFilter
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters
import com.vinayakmishra.afterburner.core.model.ActivityRow
import com.vinayakmishra.afterburner.core.model.BodyMetricRow
import com.vinayakmishra.afterburner.core.model.DayRow
import io.github.jan.supabase.auth.auth
import io.github.jan.supabase.postgrest.postgrest
import java.time.Duration
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.format.DateTimeFormatter

class SyncWorker(
    context: Context,
    params: WorkerParameters,
) : CoroutineWorker(context, params) {

    override suspend fun doWork(): Result {
        val syncManager = SyncManager(applicationContext)
        syncManager.flush()

        if (!syncHealthConnect()) return Result.retry()

        return Result.success()
    }

    private suspend fun syncHealthConnect(): Boolean {
        val supabase = SupabaseModule.client
        val userId = supabase.auth.currentUserOrNull()?.id ?: return true

        if (HealthConnectClient.getSdkStatus(applicationContext) != HealthConnectClient.SDK_AVAILABLE) {
            return true
        }

        val hc = HealthConnectClient.getOrCreate(applicationContext)
        val granted = hc.permissionController.getGrantedPermissions()
        if (granted.isEmpty()) return true

        val zone = ZoneId.systemDefault()
        val today = LocalDate.now()
        val from = today.minusDays(6)
        val startInstant = from.atStartOfDay(zone).toInstant()
        val endInstant = today.plusDays(1).atStartOfDay(zone).toInstant()
        val timeRange = TimeRangeFilter.between(startInstant, endInstant)

        val existingDays = supabase.postgrest["days"].select {
            filter {
                eq("user_id", userId)
                gte("date", from.toString())
                lte("date", today.toString())
            }
        }.decodeList<DayRow>()
        val manualDates = existingDays.filter { it.wakeTime != null || it.sleepTime != null }.map { it.date }.toSet()

        val existingActivities = supabase.postgrest["activities"].select {
            filter {
                eq("user_id", userId)
                gte("date", from.toString())
                lte("date", today.toString())
            }
        }.decodeList<ActivityRow>()

        syncWeight(hc, timeRange, userId, from, today, zone)
        syncSleep(hc, timeRange, userId, manualDates, zone)
        syncExercises(hc, timeRange, userId, existingActivities, zone)

        return true
    }

    private suspend fun syncWeight(
        hc: HealthConnectClient,
        timeRange: TimeRangeFilter,
        userId: String,
        from: LocalDate,
        to: LocalDate,
        zone: ZoneId,
    ) {
        val weights = hc.readRecords(ReadRecordsRequest(WeightRecord::class, timeRange))

        val existingMetrics = SupabaseModule.client.postgrest["body_metrics"].select {
            filter {
                eq("user_id", userId)
                gte("date", from.toString())
                lte("date", to.toString())
            }
        }.decodeList<BodyMetricRow>()
        val manualWeightDates = existingMetrics.filter { it.weightKg != null }.map { it.date }.toSet()

        val byDate = weights.records.groupBy {
            it.time.atZone(zone).toLocalDate().toString()
        }
        for ((date, recs) in byDate) {
            if (date in manualWeightDates) continue
            val latest = recs.maxByOrNull { it.time }?.weight?.inKilograms ?: continue
            SupabaseModule.client.postgrest["body_metrics"].upsert(
                BodyMetricRow(userId = userId, date = date, weightKg = latest)
            ) { onConflict = "user_id,date" }
        }
    }

    private suspend fun syncSleep(
        hc: HealthConnectClient,
        timeRange: TimeRangeFilter,
        userId: String,
        manualDates: Set<String>,
        zone: ZoneId,
    ) {
        val sleeps = hc.readRecords(ReadRecordsRequest(SleepSessionRecord::class, timeRange))

        for (s in sleeps.records) {
            val wakeDate = s.endTime.atZone(zone).toLocalDate().toString()
            if (wakeDate in manualDates) continue

            val sleepTime = s.startTime.atZone(zone).toLocalTime().format(DateTimeFormatter.ofPattern("HH:mm"))
            val wakeTime = s.endTime.atZone(zone).toLocalTime().format(DateTimeFormatter.ofPattern("HH:mm"))

            SupabaseModule.client.postgrest["days"].upsert(
                DayRow(userId = userId, date = wakeDate, wakeTime = wakeTime, sleepTime = sleepTime)
            ) { onConflict = "user_id,date" }
        }
    }

    private suspend fun syncExercises(
        hc: HealthConnectClient,
        timeRange: TimeRangeFilter,
        userId: String,
        existingActivities: List<ActivityRow>,
        zone: ZoneId,
    ) {
        val exercises = hc.readRecords(ReadRecordsRequest(ExerciseSessionRecord::class, timeRange))

        val existingKey = existingActivities.map { "${it.date}_${it.sport}_${it.durationS}" }.toSet()

        for (ex in exercises.records) {
            val date = ex.startTime.atZone(zone).toLocalDate().toString()
            val sport = mapExerciseType(ex.exerciseType)
            val durationS = Duration.between(ex.startTime, ex.endTime).seconds.toInt()
            val key = "${date}_${sport}_$durationS"

            if (key in existingKey) continue

            SupabaseModule.client.postgrest["activities"].insert(
                ActivityRow(
                    userId = userId,
                    date = date,
                    sport = sport,
                    durationS = durationS,
                    source = "healthconnect",
                )
            )
        }
    }

    private fun mapExerciseType(type: Int): String = when (type) {
        ExerciseSessionRecord.EXERCISE_TYPE_RUNNING,
        ExerciseSessionRecord.EXERCISE_TYPE_RUNNING_TREADMILL -> "running"
        ExerciseSessionRecord.EXERCISE_TYPE_BIKING,
        ExerciseSessionRecord.EXERCISE_TYPE_BIKING_STATIONARY -> "cycling"
        ExerciseSessionRecord.EXERCISE_TYPE_SWIMMING_OPEN_WATER,
        ExerciseSessionRecord.EXERCISE_TYPE_SWIMMING_POOL -> "swimming"
        ExerciseSessionRecord.EXERCISE_TYPE_YOGA -> "yoga"
        ExerciseSessionRecord.EXERCISE_TYPE_WEIGHTLIFTING,
        ExerciseSessionRecord.EXERCISE_TYPE_STRENGTH_TRAINING -> "gym"
        else -> "other"
    }
}
