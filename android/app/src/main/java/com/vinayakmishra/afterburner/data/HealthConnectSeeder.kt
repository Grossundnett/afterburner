package com.vinayakmishra.afterburner.data

import android.content.Context
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.records.ExerciseSessionRecord
import androidx.health.connect.client.records.SleepSessionRecord
import androidx.health.connect.client.records.StepsRecord
import androidx.health.connect.client.records.WeightRecord
import androidx.health.connect.client.units.Mass
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.ZoneOffset

object HealthConnectSeeder {

    suspend fun seed(context: Context) {
        val client = HealthConnectClient.getOrCreate(context)
        val zone = ZoneId.systemDefault()
        val today = LocalDate.now()
        val offset = zone.rules.getOffset(Instant.now())

        val records = mutableListOf<androidx.health.connect.client.records.Record>()

        for (daysAgo in 0..6) {
            val date = today.minusDays(daysAgo.toLong())
            val dayStart = date.atStartOfDay(zone).toInstant()

            records += StepsRecord(
                count = (5000L..12000L).random(),
                startTime = dayStart.plusSeconds(8 * 3600),
                endTime = dayStart.plusSeconds(9 * 3600),
                startZoneOffset = offset,
                endZoneOffset = offset,
                metadata = androidx.health.connect.client.records.metadata.Metadata.manualEntry(),
            )

            records += WeightRecord(
                weight = Mass.kilograms(64.0 + (daysAgo * 0.15)),
                time = dayStart.plusSeconds(7 * 3600),
                zoneOffset = offset,
                metadata = androidx.health.connect.client.records.metadata.Metadata.manualEntry(),
            )

            records += SleepSessionRecord(
                startTime = date.minusDays(1).atTime(23, 0).toInstant(offset),
                endTime = date.atTime(6, 30).toInstant(offset),
                startZoneOffset = offset,
                endZoneOffset = offset,
                metadata = androidx.health.connect.client.records.metadata.Metadata.manualEntry(),
            )

            if (daysAgo % 2 == 0) {
                records += ExerciseSessionRecord(
                    exerciseType = ExerciseSessionRecord.EXERCISE_TYPE_RUNNING,
                    startTime = dayStart.plusSeconds(6 * 3600),
                    endTime = dayStart.plusSeconds(6 * 3600 + 2400),
                    startZoneOffset = offset,
                    endZoneOffset = offset,
                    title = "Morning run",
                    metadata = androidx.health.connect.client.records.metadata.Metadata.manualEntry(),
                )
            }
        }

        client.insertRecords(records)
    }
}
