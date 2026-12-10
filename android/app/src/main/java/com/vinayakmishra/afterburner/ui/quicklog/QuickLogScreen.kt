package com.vinayakmishra.afterburner.ui.quicklog

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.vinayakmishra.afterburner.core.model.BlockerCodes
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

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun QuickLogScreen(viewModel: QuickLogViewModel) {
    val s by viewModel.state.collectAsState()

    if (s.isLoading) {
        Box(Modifier.fillMaxSize().background(Bg), contentAlignment = Alignment.Center) {
            CircularProgressIndicator(color = Accent)
        }
        return
    }

    val fieldColors = OutlinedTextFieldDefaults.colors(
        focusedTextColor = TextPrimary,
        unfocusedTextColor = TextPrimary,
        focusedBorderColor = Accent,
        unfocusedBorderColor = Border,
        cursorColor = Accent,
        focusedLabelColor = Accent,
        unfocusedLabelColor = TextMuted,
    )
    val shape = RoundedCornerShape(8.dp)

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Bg)
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 20.dp, vertical = 16.dp),
    ) {
        Text(
            text = "Quick log",
            fontFamily = CascadiaMono,
            fontWeight = FontWeight.Bold,
            fontSize = 20.sp,
            color = TextPrimary,
        )
        Text(
            text = s.date,
            fontFamily = CascadiaMono,
            fontSize = 13.sp,
            color = TextMuted,
        )

        Spacer(Modifier.height(20.dp))

        // --- Wake / Sleep ---
        SectionLabel("Wake & sleep")
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            OutlinedTextField(
                value = s.wakeTime,
                onValueChange = viewModel::updateWakeTime,
                label = { Text("Wake", fontFamily = CascadiaMono, fontSize = 12.sp) },
                placeholder = { Text("06:30", color = TextMuted, fontFamily = CascadiaMono, fontSize = 13.sp) },
                modifier = Modifier.weight(1f),
                shape = shape,
                colors = fieldColors,
                singleLine = true,
                textStyle = androidx.compose.ui.text.TextStyle(fontFamily = CascadiaMono, fontSize = 15.sp),
            )
            OutlinedTextField(
                value = s.sleepTime,
                onValueChange = viewModel::updateSleepTime,
                label = { Text("Sleep", fontFamily = CascadiaMono, fontSize = 12.sp) },
                placeholder = { Text("23:00", color = TextMuted, fontFamily = CascadiaMono, fontSize = 13.sp) },
                modifier = Modifier.weight(1f),
                shape = shape,
                colors = fieldColors,
                singleLine = true,
                textStyle = androidx.compose.ui.text.TextStyle(fontFamily = CascadiaMono, fontSize = 15.sp),
            )
        }

        Spacer(Modifier.height(20.dp))

        // --- Weight ---
        SectionLabel("Weight")
        OutlinedTextField(
            value = s.weightKg,
            onValueChange = viewModel::updateWeightKg,
            label = { Text("kg", fontFamily = CascadiaMono, fontSize = 12.sp) },
            placeholder = { Text("65.2", color = TextMuted, fontFamily = CascadiaMono, fontSize = 13.sp) },
            modifier = Modifier.fillMaxWidth(),
            shape = shape,
            colors = fieldColors,
            singleLine = true,
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
            textStyle = androidx.compose.ui.text.TextStyle(fontFamily = CascadiaMono, fontSize = 15.sp),
        )

        Spacer(Modifier.height(20.dp))

        // --- Blocker ---
        SectionLabel("Blocker")
        FlowRow(
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            BlockerCodes.entries.forEach { (code, label) ->
                val selected = s.blockerCode == code
                Box(
                    modifier = Modifier
                        .clip(RoundedCornerShape(6.dp))
                        .background(if (selected) Accent.copy(alpha = 0.15f) else Surface)
                        .border(
                            width = 1.dp,
                            color = if (selected) Accent else Border,
                            shape = RoundedCornerShape(6.dp),
                        )
                        .clickable {
                            viewModel.updateBlockerCode(if (selected) null else code)
                        }
                        .padding(horizontal = 12.dp, vertical = 8.dp),
                ) {
                    Text(
                        text = label,
                        fontFamily = CascadiaMono,
                        fontSize = 12.sp,
                        color = if (selected) Accent else TextMuted,
                    )
                }
            }
        }

        Spacer(Modifier.height(20.dp))

        // --- Activity ---
        SectionLabel("Activity")
        FlowRow(
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            s.sports.forEach { sport ->
                val selected = s.sport == sport.slug
                Box(
                    modifier = Modifier
                        .clip(RoundedCornerShape(6.dp))
                        .background(if (selected) Accent.copy(alpha = 0.15f) else Surface)
                        .border(
                            width = 1.dp,
                            color = if (selected) Accent else Border,
                            shape = RoundedCornerShape(6.dp),
                        )
                        .clickable {
                            viewModel.updateSport(if (selected) null else sport.slug)
                        }
                        .padding(horizontal = 12.dp, vertical = 8.dp),
                ) {
                    Text(
                        text = sport.label,
                        fontFamily = CascadiaMono,
                        fontSize = 12.sp,
                        color = if (selected) Accent else TextMuted,
                    )
                }
            }
        }

        if (s.sport != null) {
            Spacer(Modifier.height(12.dp))
            val sportRow = s.sports.firstOrNull { it.slug == s.sport }

            if (sportRow?.hasDistance == true) {
                OutlinedTextField(
                    value = s.distanceKm,
                    onValueChange = viewModel::updateDistanceKm,
                    label = { Text("Distance (km)", fontFamily = CascadiaMono, fontSize = 12.sp) },
                    modifier = Modifier.fillMaxWidth(),
                    shape = shape,
                    colors = fieldColors,
                    singleLine = true,
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                    textStyle = androidx.compose.ui.text.TextStyle(fontFamily = CascadiaMono, fontSize = 15.sp),
                )
                Spacer(Modifier.height(8.dp))
            }

            OutlinedTextField(
                value = s.durationMin,
                onValueChange = viewModel::updateDurationMin,
                label = { Text("Duration (min)", fontFamily = CascadiaMono, fontSize = 12.sp) },
                modifier = Modifier.fillMaxWidth(),
                shape = shape,
                colors = fieldColors,
                singleLine = true,
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                textStyle = androidx.compose.ui.text.TextStyle(fontFamily = CascadiaMono, fontSize = 15.sp),
            )
            Spacer(Modifier.height(8.dp))

            OutlinedTextField(
                value = s.activityNotes,
                onValueChange = viewModel::updateActivityNotes,
                label = { Text("Notes", fontFamily = CascadiaMono, fontSize = 12.sp) },
                modifier = Modifier.fillMaxWidth(),
                shape = shape,
                colors = fieldColors,
                maxLines = 3,
                textStyle = androidx.compose.ui.text.TextStyle(fontFamily = CascadiaMono, fontSize = 14.sp),
            )
        }

        Spacer(Modifier.height(24.dp))

        // --- Save ---
        Button(
            onClick = viewModel::save,
            enabled = !s.isSaving,
            modifier = Modifier.fillMaxWidth().height(52.dp),
            shape = shape,
            colors = ButtonDefaults.buttonColors(containerColor = Accent),
        ) {
            if (s.isSaving) {
                CircularProgressIndicator(Modifier.size(20.dp), color = TextPrimary, strokeWidth = 2.dp)
            } else {
                Text(
                    text = "Save",
                    fontFamily = CascadiaMono,
                    fontWeight = FontWeight.SemiBold,
                    fontSize = 16.sp,
                    color = TextPrimary,
                )
            }
        }

        // --- Result ---
        when (val r = s.saveResult) {
            is SaveResult.Success -> {
                Spacer(Modifier.height(12.dp))
                Text("Saved", fontFamily = CascadiaMono, fontSize = 13.sp, color = Good)
            }
            is SaveResult.Queued -> {
                Spacer(Modifier.height(12.dp))
                Text(
                    "Saved offline (${r.pending} pending)",
                    fontFamily = CascadiaMono,
                    fontSize = 13.sp,
                    color = Signal,
                )
            }
            is SaveResult.Error -> {
                Spacer(Modifier.height(12.dp))
                Text(r.message, fontFamily = CascadiaMono, fontSize = 13.sp, color = Bad)
            }
            null -> {}
        }

        if (s.pendingCount > 0 && s.saveResult !is SaveResult.Queued) {
            Spacer(Modifier.height(8.dp))
            Text(
                "${s.pendingCount} entries waiting to sync",
                fontFamily = CascadiaMono,
                fontSize = 12.sp,
                color = Signal,
            )
        }

        Spacer(Modifier.height(32.dp))
    }
}

@Composable
private fun SectionLabel(text: String) {
    Text(
        text = text,
        fontFamily = CascadiaMono,
        fontWeight = FontWeight.SemiBold,
        fontSize = 13.sp,
        color = TextMuted,
        modifier = Modifier.padding(bottom = 8.dp),
    )
}
