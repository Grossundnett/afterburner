package com.vinayakmishra.afterburner.ui.races

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.SecondaryTabRow
import androidx.compose.material3.Tab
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
import com.vinayakmishra.afterburner.core.model.RaceRow
import com.vinayakmishra.afterburner.core.model.UpdateRow
import com.vinayakmishra.afterburner.ui.theme.Accent
import com.vinayakmishra.afterburner.ui.theme.Bad
import com.vinayakmishra.afterburner.ui.theme.Bg
import com.vinayakmishra.afterburner.ui.theme.Border
import com.vinayakmishra.afterburner.ui.theme.CascadiaMono
import com.vinayakmishra.afterburner.ui.theme.Signal
import com.vinayakmishra.afterburner.ui.theme.Surface
import com.vinayakmishra.afterburner.ui.theme.TextMuted
import com.vinayakmishra.afterburner.ui.theme.TextPrimary

@Composable
fun RacesScreen(viewModel: RacesViewModel) {
    val s by viewModel.state.collectAsState()

    Column(Modifier.fillMaxSize().background(Bg).statusBarsPadding()) {
        @OptIn(androidx.compose.material3.ExperimentalMaterial3Api::class)
        SecondaryTabRow(
            selectedTabIndex = s.tab,
            containerColor = Bg,
            contentColor = Accent,
        ) {
            Tab(
                selected = s.tab == 0,
                onClick = { viewModel.setTab(0) },
                text = {
                    Text("Races", fontFamily = CascadiaMono, fontSize = 13.sp,
                        color = if (s.tab == 0) Accent else TextMuted)
                },
            )
            Tab(
                selected = s.tab == 1,
                onClick = { viewModel.setTab(1) },
                text = {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text("Updates", fontFamily = CascadiaMono, fontSize = 13.sp,
                            color = if (s.tab == 1) Accent else TextMuted)
                        if (s.updates.isNotEmpty()) {
                            Spacer(Modifier.width(6.dp))
                            Box(
                                Modifier
                                    .clip(RoundedCornerShape(10.dp))
                                    .background(Signal)
                                    .padding(horizontal = 6.dp, vertical = 1.dp),
                            ) {
                                Text(
                                    "${s.updates.size}",
                                    fontFamily = CascadiaMono,
                                    fontSize = 10.sp,
                                    color = Bg,
                                    fontWeight = FontWeight.Bold,
                                )
                            }
                        }
                    }
                },
            )
        }

        if (s.isLoading) {
            Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                CircularProgressIndicator(color = Accent)
            }
            return
        }

        if (s.error != null) {
            Box(Modifier.fillMaxSize().padding(24.dp), contentAlignment = Alignment.Center) {
                Text(s.error!!, fontFamily = CascadiaMono, fontSize = 14.sp, color = Bad)
            }
            return
        }

        when (s.tab) {
            0 -> RacesList(s.races, s.userRaces.map { it.raceId }.toSet())
            1 -> UpdatesList(s.updates)
        }
    }
}

@Composable
private fun RacesList(races: List<RaceRow>, interestedIds: Set<String>) {
    if (races.isEmpty()) {
        Box(Modifier.fillMaxSize().padding(24.dp), contentAlignment = Alignment.Center) {
            Text("No races found", fontFamily = CascadiaMono, fontSize = 14.sp, color = TextMuted)
        }
        return
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize().padding(horizontal = 16.dp, vertical = 8.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        items(races, key = { it.id }) { race ->
            RaceCard(race, interested = race.id in interestedIds)
        }
    }
}

@Composable
private fun RaceCard(race: RaceRow, interested: Boolean) {
    val shape = RoundedCornerShape(10.dp)
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .clip(shape)
            .background(Surface)
            .border(1.dp, if (interested) Accent.copy(alpha = 0.4f) else Border, shape)
            .padding(14.dp),
    ) {
        Row(
            Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.Top,
        ) {
            Text(
                text = race.name,
                fontFamily = CascadiaMono,
                fontWeight = FontWeight.SemiBold,
                fontSize = 14.sp,
                color = TextPrimary,
                modifier = Modifier.weight(1f),
            )
            if (interested) {
                Spacer(Modifier.width(8.dp))
                Text("TARGET", fontFamily = CascadiaMono, fontSize = 10.sp, color = Signal, fontWeight = FontWeight.Bold)
            }
        }
        Spacer(Modifier.height(4.dp))
        Row {
            Text(race.sport, fontFamily = CascadiaMono, fontSize = 11.sp, color = TextMuted)
            val dist = race.distance
            if (dist != null) {
                Text(" · $dist", fontFamily = CascadiaMono, fontSize = 11.sp, color = TextMuted)
            }
        }
        Row {
            val dt = race.date
            if (dt != null) {
                Text(dt, fontFamily = CascadiaMono, fontSize = 11.sp, color = TextMuted)
            }
            val c = race.city
            val st = race.state
            if (c != null || st != null) {
                Text(
                    " · ${listOfNotNull(c, st).joinToString(", ")}",
                    fontFamily = CascadiaMono,
                    fontSize = 11.sp,
                    color = TextMuted,
                )
            }
        }
    }
}

@Composable
private fun UpdatesList(updates: List<UpdateRow>) {
    if (updates.isEmpty()) {
        Box(Modifier.fillMaxSize().padding(24.dp), contentAlignment = Alignment.Center) {
            Text("No updates", fontFamily = CascadiaMono, fontSize = 14.sp, color = TextMuted)
        }
        return
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize().padding(horizontal = 16.dp, vertical = 8.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        items(updates, key = { "${it.raceId}_${it.occursAt}" }) { update ->
            UpdateCard(update)
        }
    }
}

@Composable
private fun UpdateCard(update: UpdateRow) {
    val shape = RoundedCornerShape(10.dp)
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .clip(shape)
            .background(Surface)
            .border(1.dp, Border, shape)
            .padding(14.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                Modifier
                    .clip(RoundedCornerShape(4.dp))
                    .background(Signal.copy(alpha = 0.15f))
                    .padding(horizontal = 6.dp, vertical = 2.dp),
            ) {
                Text(update.kind, fontFamily = CascadiaMono, fontSize = 10.sp, color = Signal)
            }
            Spacer(Modifier.width(8.dp))
            Text(update.occursAt.take(10), fontFamily = CascadiaMono, fontSize = 11.sp, color = TextMuted)
        }
        Spacer(Modifier.height(6.dp))
        Text(
            update.raceName,
            fontFamily = CascadiaMono,
            fontWeight = FontWeight.SemiBold,
            fontSize = 14.sp,
            color = TextPrimary,
        )
        Row {
            Text(update.sport, fontFamily = CascadiaMono, fontSize = 11.sp, color = TextMuted)
            val c = update.city
            if (c != null) {
                Text(" · $c", fontFamily = CascadiaMono, fontSize = 11.sp, color = TextMuted)
            }
        }
    }
}
