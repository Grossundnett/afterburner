package com.vinayakmishra.afterburner.data

import android.content.Context
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.PermissionController
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.ExerciseSessionRecord
import androidx.health.connect.client.records.HeartRateRecord
import androidx.health.connect.client.records.SleepSessionRecord
import androidx.health.connect.client.records.StepsRecord
import androidx.health.connect.client.records.WeightRecord
import androidx.health.connect.client.request.ReadRecordsRequest
import androidx.health.connect.client.time.TimeRangeFilter
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId

data class HealthConnectDay(
    val date: LocalDate,
    val steps: Long?,
    val weightKg: Double?,
    val sleepMinutes: Long?,
    val exercises: List<HealthConnectExercise>,
)

data class HealthConnectExercise(
    val type: Int,
    val startTime: Instant,
    val endTime: Instant,
    val title: String?,
)

class HealthConnectRepository(private val context: Context) {

    companion object {
        val PERMISSIONS = setOf(
            HealthPermission.getReadPermission(StepsRecord::class),
            HealthPermission.getReadPermission(HeartRateRecord::class),
            HealthPermission.getReadPermission(SleepSessionRecord::class),
            HealthPermission.getReadPermission(WeightRecord::class),
            HealthPermission.getReadPermission(ExerciseSessionRecord::class),
        )

        fun requestPermissionContract() =
            PermissionController.createRequestPermissionResultContract()
    }

    private val client: HealthConnectClient by lazy {
        HealthConnectClient.getOrCreate(context)
    }

    fun isAvailable(): Boolean =
        HealthConnectClient.getSdkStatus(context) == HealthConnectClient.SDK_AVAILABLE

    suspend fun hasAllPermissions(): Boolean {
        val granted = client.permissionController.getGrantedPermissions()
        return PERMISSIONS.all { it in granted }
    }

    suspend fun readDays(from: LocalDate, to: LocalDate): List<HealthConnectDay> {
        val zone = ZoneId.systemDefault()
        val startInstant = from.atStartOfDay(zone).toInstant()
        val endInstant = to.plusDays(1).atStartOfDay(zone).toInstant()
        val timeRange = TimeRangeFilter.between(startInstant, endInstant)

        val steps = client.readRecords(ReadRecordsRequest(StepsRecord::class, timeRange))
        val weights = client.readRecords(ReadRecordsRequest(WeightRecord::class, timeRange))
        val sleeps = client.readRecords(ReadRecordsRequest(SleepSessionRecord::class, timeRange))
        val exercises = client.readRecords(ReadRecordsRequest(ExerciseSessionRecord::class, timeRange))

        val dates = generateSequence(from) { it.plusDays(1) }.takeWhile { !it.isAfter(to) }
        return dates.map { date ->
            val dayStart = date.atStartOfDay(zone).toInstant()
            val dayEnd = date.plusDays(1).atStartOfDay(zone).toInstant()

            val daySteps = steps.records
                .filter { it.startTime >= dayStart && it.startTime < dayEnd }
                .sumOf { it.count }
                .takeIf { it > 0 }

            val dayWeight = weights.records
                .filter { it.time >= dayStart && it.time < dayEnd }
                .maxByOrNull { it.time }
                ?.weight?.inKilograms

            val daySleep = sleeps.records
                .filter { it.startTime >= dayStart && it.endTime <= dayEnd.plusSeconds(3600 * 4) }
                .maxByOrNull { it.endTime.epochSecond - it.startTime.epochSecond }
                ?.let { java.time.Duration.between(it.startTime, it.endTime).toMinutes() }

            val dayExercises = exercises.records
                .filter { it.startTime >= dayStart && it.startTime < dayEnd }
                .map {
                    HealthConnectExercise(
                        type = it.exerciseType,
                        startTime = it.startTime,
                        endTime = it.endTime,
                        title = it.title,
                    )
                }

            HealthConnectDay(
                date = date,
                steps = daySteps,
                weightKg = dayWeight,
                sleepMinutes = daySleep,
                exercises = dayExercises,
            )
        }.toList()
    }
}
