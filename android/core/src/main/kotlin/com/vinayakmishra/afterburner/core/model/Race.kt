package com.vinayakmishra.afterburner.core.model

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

@Serializable
data class RaceRow(
    val id: String,
    val name: String,
    val sport: String,
    val distance: String? = null,
    val date: String? = null,
    @SerialName("date_end") val dateEnd: String? = null,
    val city: String? = null,
    val state: String? = null,
    @SerialName("registration_url") val registrationUrl: String? = null,
    val price: String? = null,
    val priority: String = "p3",
    val gone: Boolean = false,
)

@Serializable
data class UserRaceRow(
    @SerialName("user_id") val userId: String,
    @SerialName("race_id") val raceId: String,
    val status: String,
)

@Serializable
data class UpdateRow(
    @SerialName("race_id") val raceId: String,
    @SerialName("race_name") val raceName: String,
    val sport: String,
    val priority: String,
    val kind: String,
    @SerialName("occurs_at") val occursAt: String,
    @SerialName("race_date") val raceDate: String? = null,
    val city: String? = null,
)
