package com.vinayakmishra.afterburner.ui.progress

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.vinayakmishra.afterburner.core.model.PanelData
import com.vinayakmishra.afterburner.ui.theme.Accent
import com.vinayakmishra.afterburner.ui.theme.Bad
import com.vinayakmishra.afterburner.ui.theme.Bg
import com.vinayakmishra.afterburner.ui.theme.CascadiaMono
import com.vinayakmishra.afterburner.ui.theme.Good
import com.vinayakmishra.afterburner.ui.theme.Signal
import com.vinayakmishra.afterburner.ui.theme.TextMuted
import com.vinayakmishra.afterburner.ui.theme.TextPrimary
import com.vinayakmishra.afterburner.ui.theme.Warn
import com.vinayakmishra.afterburner.core.DesignTokens
import androidx.compose.ui.graphics.Color

@Composable
fun ProgressScreen(viewModel: ProgressViewModel) {
    val s by viewModel.state.collectAsState()

    if (s.isLoading) {
        Box(Modifier.fillMaxSize().background(Bg), contentAlignment = Alignment.Center) {
            CircularProgressIndicator(color = Accent)
        }
        return
    }

    if (s.error != null) {
        Box(Modifier.fillMaxSize().background(Bg).padding(24.dp), contentAlignment = Alignment.Center) {
            Text(s.error!!, fontFamily = CascadiaMono, fontSize = 14.sp, color = Bad)
        }
        return
    }

    val panel = s.panel ?: return

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Bg)
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 16.dp, vertical = 16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        // HUD strip
        HudStrip(panel)

        // Streak
        StreakCard(panel)

        // This week vs last
        WeekCard(panel)

        // Weight
        if (panel.weight.hasData) WeightCard(panel)

        // Sleep
        if (panel.sleep.hasData) SleepCard(panel)

        // Running
        if (panel.running.hasData) RunningCard(panel)

        // Readiness
        if (panel.readiness?.hasTarget == true) ReadinessCard(panel)

        // Target race
        if (panel.targetRace.hasTarget) RaceCard(panel)

        Spacer(Modifier.height(16.dp))
    }
}

@Composable
private fun HudStrip(p: PanelData) {
    Row(
        Modifier.fillMaxWidth().padding(vertical = 8.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
    ) {
        Column {
            Text("STREAK", fontFamily = CascadiaMono, fontSize = 10.sp, color = TextMuted, letterSpacing = 1.sp)
            Text(
                "${p.streaks.currentStreak}d",
                fontFamily = CascadiaMono,
                fontWeight = FontWeight.Bold,
                fontSize = 20.sp,
                color = if (p.streaks.currentStreak > 0) Good else TextMuted,
            )
        }
        Column(horizontalAlignment = Alignment.End) {
            Text("THIS WEEK", fontFamily = CascadiaMono, fontSize = 10.sp, color = TextMuted, letterSpacing = 1.sp)
            Text(
                "${p.weekComparison.thisWeek.sessions} sessions",
                fontFamily = CascadiaMono,
                fontWeight = FontWeight.Bold,
                fontSize = 14.sp,
                color = TextPrimary,
            )
        }
        if (p.targetRace.hasTarget) {
            Column(horizontalAlignment = Alignment.End) {
                Text("RACE", fontFamily = CascadiaMono, fontSize = 10.sp, color = TextMuted, letterSpacing = 1.sp)
                Text(
                    "${p.targetRace.daysAway ?: "?"}d",
                    fontFamily = CascadiaMono,
                    fontWeight = FontWeight.Bold,
                    fontSize = 14.sp,
                    color = Signal,
                )
            }
        }
    }
}

@Composable
private fun StreakCard(p: PanelData) {
    PanelCard(title = "STREAK", accentColor = Accent) {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            Column {
                HeroNumber("${p.streaks.currentStreak}", "days")
                SubLabel("Current")
            }
            Column(horizontalAlignment = Alignment.End) {
                HeroNumber("${p.streaks.longestStreak}", "days", TextMuted)
                SubLabel("Best")
            }
        }
    }
}

@Composable
private fun WeekCard(p: PanelData) {
    val tw = p.weekComparison.thisWeek
    val lw = p.weekComparison.lastWeek
    val diff = tw.sessions - lw.sessions
    val diffColor = when {
        diff > 0 -> Good
        diff < 0 -> Bad
        else -> TextMuted
    }
    PanelCard(title = "THIS WEEK", accentColor = Signal) {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            Column {
                HeroNumber("${tw.sessions}", "sessions")
                if (tw.totalKm > 0) SubLabel("%.1f km total".format(tw.totalKm))
            }
            Column(horizontalAlignment = Alignment.End) {
                val sign = if (diff > 0) "+" else ""
                Text(
                    "$sign$diff vs last week",
                    fontFamily = CascadiaMono,
                    fontSize = 13.sp,
                    color = diffColor,
                )
                if (lw.sessions > 0) SubLabel("${lw.sessions} last week")
            }
        }
    }
}

@Composable
private fun WeightCard(p: PanelData) {
    val w = p.weight
    val sportColor = Color(DesignTokens.Sports.colorFor("body"))
    PanelCard(title = "WEIGHT", accentColor = sportColor) {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            Column {
                HeroNumber("%.1f".format(w.latest ?: 0.0), "kg")
                val changeStr = w.change?.let {
                    val sign = if (it > 0) "+" else ""
                    "$sign%.1f kg (7d)".format(it)
                } ?: "no trend"
                SubLabel(changeStr)
            }
            Column(horizontalAlignment = Alignment.End) {
                val gMin = w.goalMinKg
                val gMax = w.goalMaxKg
                if (gMin != null && gMax != null) {
                    SubLabel("Goal: ${gMin.toInt()}–${gMax.toInt()} kg")
                    if (w.atGoal == true) {
                        Text("At goal", fontFamily = CascadiaMono, fontSize = 12.sp, color = Good)
                    } else if (w.projectedDate != null) {
                        SubLabel("→ ${w.projectedDate}")
                    }
                }
            }
        }
    }
}

@Composable
private fun SleepCard(p: PanelData) {
    val s = p.sleep
    PanelCard(title = "SLEEP", accentColor = Color(DesignTokens.Sports.colorFor("sleep"))) {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            Column {
                val dur = s.avgDurationH?.let { "%.1f".format(it) } ?: "—"
                HeroNumber(dur, "h avg")
            }
            Column(horizontalAlignment = Alignment.End) {
                val wake = s.avgWakeH?.let {
                    val h = it.toInt()
                    val m = ((it - h) * 60).toInt()
                    "%02d:%02d".format(h, m)
                } ?: "—"
                Text(wake, fontFamily = CascadiaMono, fontSize = 18.sp, fontWeight = FontWeight.Bold, color = TextPrimary)
                SubLabel("avg wake")
            }
        }
    }
}

@Composable
private fun RunningCard(p: PanelData) {
    val r = p.running
    val runColor = Color(DesignTokens.Sports.colorFor("run"))
    PanelCard(title = "RUNNING", accentColor = runColor) {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            Column {
                val pace = r.recentAvgPace?.let {
                    val min = it.toInt() / 60
                    val sec = it.toInt() % 60
                    "%d:%02d".format(min, sec)
                } ?: "—"
                HeroNumber(pace, "/km")
                SubLabel("recent avg")
            }
            Column(horizontalAlignment = Alignment.End) {
                val prior = r.priorAvgPace?.let {
                    val min = it.toInt() / 60
                    val sec = it.toInt() % 60
                    "%d:%02d".format(min, sec)
                } ?: "—"
                Text(prior, fontFamily = CascadiaMono, fontSize = 18.sp, fontWeight = FontWeight.Bold, color = TextMuted)
                SubLabel("prior avg")
            }
        }
    }
}

@Composable
private fun ReadinessCard(p: PanelData) {
    val r = p.readiness ?: return
    val color = when {
        (r.overall ?: 0) >= 70 -> Good
        (r.overall ?: 0) >= 40 -> Warn
        else -> Bad
    }
    PanelCard(title = "READINESS", accentColor = color) {
        HeroNumber("${r.overall ?: 0}", "%", color)
        val vt = r.verdictText
        if (vt != null) {
            Spacer(Modifier.height(4.dp))
            SubLabel(vt)
        }
    }
}

@Composable
private fun RaceCard(p: PanelData) {
    val t = p.targetRace
    PanelCard(title = "TARGET RACE", accentColor = Signal) {
        Text(
            t.name ?: "Race",
            fontFamily = CascadiaMono,
            fontWeight = FontWeight.SemiBold,
            fontSize = 15.sp,
            color = TextPrimary,
        )
        Spacer(Modifier.height(4.dp))
        Row {
            val dist = t.distance
            if (dist != null) {
                Text(dist, fontFamily = CascadiaMono, fontSize = 12.sp, color = TextMuted)
                Spacer(Modifier.width(8.dp))
            }
            val dt = t.date
            if (dt != null) {
                Text(dt, fontFamily = CascadiaMono, fontSize = 12.sp, color = TextMuted)
            }
        }
        Spacer(Modifier.height(8.dp))
        HeroNumber("${t.daysAway ?: "?"}", "days away", Signal)
    }
}
