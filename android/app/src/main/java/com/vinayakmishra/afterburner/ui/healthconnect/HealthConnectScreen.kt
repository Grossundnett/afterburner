package com.vinayakmishra.afterburner.ui.healthconnect

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.vinayakmishra.afterburner.BuildConfig
import com.vinayakmishra.afterburner.data.HealthConnectDay
import com.vinayakmishra.afterburner.data.HealthConnectRepository
import com.vinayakmishra.afterburner.ui.theme.Accent
import com.vinayakmishra.afterburner.ui.theme.Bad
import com.vinayakmishra.afterburner.ui.theme.Bg
import com.vinayakmishra.afterburner.ui.theme.Border
import com.vinayakmishra.afterburner.ui.theme.CascadiaMono
import com.vinayakmishra.afterburner.ui.theme.Good
import com.vinayakmishra.afterburner.ui.theme.Signal
import com.vinayakmishra.afterburner.ui.theme.Surface
import com.vinayakmishra.afterburner.ui.theme.TextMuted
import com.vinayakmishra.afterburner.ui.theme.TextPrimary

@Composable
fun HealthConnectScreen(viewModel: HealthConnectViewModel) {
    val s by viewModel.state.collectAsState()

    val permissionLauncher = rememberLauncherForActivityResult(
        HealthConnectRepository.requestPermissionContract()
    ) { granted ->
        viewModel.onPermissionsResult(granted)
    }

    Column(
        modifier = Modifier.fillMaxSize().background(Bg).statusBarsPadding().padding(24.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Text(
            "HEALTH CONNECT",
            fontFamily = CascadiaMono,
            fontWeight = FontWeight.Bold,
            fontSize = 18.sp,
            color = Accent,
            letterSpacing = 2.sp,
        )

        Spacer(Modifier.height(24.dp))

        if (s.isLoading) {
            Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                CircularProgressIndicator(color = Accent)
            }
            return
        }

        if (!s.available) {
            UnavailableCard()
            return
        }

        if (!s.permissionsGranted) {
            RationaleCard(
                onGrant = { permissionLauncher.launch(HealthConnectRepository.PERMISSIONS) },
                denied = s.permissionsRequested,
            )
            return
        }

        if (s.error != null) {
            Text(s.error!!, fontFamily = CascadiaMono, fontSize = 13.sp, color = Bad)
            Spacer(Modifier.height(12.dp))
        }

        if (BuildConfig.DEBUG) {
            Button(
                onClick = { viewModel.seedTestData() },
                colors = ButtonDefaults.buttonColors(containerColor = Signal),
                shape = RoundedCornerShape(8.dp),
            ) {
                Text(
                    if (s.seeded) "Seeded ✓" else "Seed test data (debug)",
                    fontFamily = CascadiaMono,
                    fontSize = 12.sp,
                    color = Bg,
                )
            }
            Spacer(Modifier.height(16.dp))
        }

        if (s.days.isEmpty()) {
            Text("No data in the last 30 days", fontFamily = CascadiaMono, fontSize = 13.sp, color = TextMuted)
        } else {
            LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                items(s.days.filter { d -> d.steps != null || d.weightKg != null || d.sleepMinutes != null || d.exercises.isNotEmpty() }) { day ->
                    DayCard(day)
                }
            }
        }
    }
}

@Composable
private fun UnavailableCard() {
    val shape = RoundedCornerShape(10.dp)
    Column(
        Modifier.fillMaxWidth().clip(shape).background(Surface).border(1.dp, Border, shape).padding(16.dp),
    ) {
        Text("Health Connect not available", fontFamily = CascadiaMono, fontWeight = FontWeight.SemiBold, fontSize = 14.sp, color = TextPrimary)
        Spacer(Modifier.height(8.dp))
        Text(
            "Install or update Health Connect from the Play Store to sync steps, weight, sleep and exercise data.",
            fontFamily = CascadiaMono,
            fontSize = 12.sp,
            color = TextMuted,
        )
    }
}

@Composable
private fun RationaleCard(onGrant: () -> Unit, denied: Boolean) {
    val shape = RoundedCornerShape(10.dp)
    Column(
        Modifier.fillMaxWidth().clip(shape).background(Surface).border(1.dp, Border, shape).padding(16.dp),
    ) {
        Text("Why we ask", fontFamily = CascadiaMono, fontWeight = FontWeight.SemiBold, fontSize = 14.sp, color = Accent)
        Spacer(Modifier.height(8.dp))
        Text(
            "Afterburner reads your steps, weight, sleep and exercise sessions from Health Connect to show them on your dashboard and track progress — no data leaves this device except to sync with your Afterburner account.",
            fontFamily = CascadiaMono,
            fontSize = 12.sp,
            color = TextMuted,
            lineHeight = 18.sp,
        )
        Spacer(Modifier.height(16.dp))
        Button(
            onClick = onGrant,
            modifier = Modifier.fillMaxWidth().height(48.dp),
            shape = RoundedCornerShape(8.dp),
            colors = ButtonDefaults.buttonColors(containerColor = Accent),
        ) {
            Text("Grant access", fontFamily = CascadiaMono, fontWeight = FontWeight.SemiBold, fontSize = 14.sp, color = TextPrimary)
        }
        if (denied) {
            Spacer(Modifier.height(8.dp))
            Text(
                "Some permissions were denied. Open Health Connect settings to grant them.",
                fontFamily = CascadiaMono,
                fontSize = 11.sp,
                color = Bad,
            )
        }
    }
}

@Composable
private fun DayCard(day: HealthConnectDay) {
    val shape = RoundedCornerShape(10.dp)
    Column(
        Modifier.fillMaxWidth().clip(shape).background(Surface).border(1.dp, Border, shape).padding(14.dp),
    ) {
        Text(day.date.toString(), fontFamily = CascadiaMono, fontWeight = FontWeight.SemiBold, fontSize = 13.sp, color = TextPrimary)
        Spacer(Modifier.height(6.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(16.dp)) {
            val steps = day.steps
            if (steps != null) {
                Metric("Steps", "%,d".format(steps))
            }
            val weight = day.weightKg
            if (weight != null) {
                Metric("Weight", "%.1f kg".format(weight))
            }
            val sleep = day.sleepMinutes
            if (sleep != null) {
                Metric("Sleep", "${sleep / 60}h ${sleep % 60}m")
            }
        }
        if (day.exercises.isNotEmpty()) {
            Spacer(Modifier.height(6.dp))
            day.exercises.forEach { ex ->
                Text(
                    "${ex.title ?: "Exercise"} · ${java.time.Duration.between(ex.startTime, ex.endTime).toMinutes()}m",
                    fontFamily = CascadiaMono,
                    fontSize = 11.sp,
                    color = Good,
                )
            }
        }
    }
}

@Composable
private fun Metric(label: String, value: String) {
    Column {
        Text(label, fontFamily = CascadiaMono, fontSize = 10.sp, color = TextMuted)
        Text(value, fontFamily = CascadiaMono, fontSize = 13.sp, color = TextPrimary, fontWeight = FontWeight.SemiBold)
    }
}
