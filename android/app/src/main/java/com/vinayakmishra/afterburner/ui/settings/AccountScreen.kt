package com.vinayakmishra.afterburner.ui.settings

import android.content.Context
import android.content.Intent
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.vinayakmishra.afterburner.ui.theme.Accent
import com.vinayakmishra.afterburner.ui.theme.Bad
import com.vinayakmishra.afterburner.ui.theme.Bg
import com.vinayakmishra.afterburner.ui.theme.CascadiaMono
import com.vinayakmishra.afterburner.ui.theme.Border
import com.vinayakmishra.afterburner.ui.theme.Good
import com.vinayakmishra.afterburner.ui.theme.Surface
import com.vinayakmishra.afterburner.ui.theme.TextMuted
import com.vinayakmishra.afterburner.ui.theme.TextPrimary

@Composable
fun AccountScreen(viewModel: AccountViewModel) {
    val s by viewModel.state.collectAsState()
    val context = LocalContext.current

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Bg)
            .padding(24.dp),
    ) {
        Text(
            text = "Your data",
            fontFamily = CascadiaMono,
            fontWeight = FontWeight.Bold,
            fontSize = 20.sp,
            color = TextPrimary,
        )

        if (s.canUseBiometric) {
            Spacer(Modifier.height(24.dp))
            Row(
                Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column(Modifier.weight(1f)) {
                    Text(
                        text = "App lock",
                        fontFamily = CascadiaMono,
                        fontWeight = FontWeight.SemiBold,
                        fontSize = 14.sp,
                        color = TextPrimary,
                    )
                    Text(
                        text = "Require fingerprint or face to open",
                        fontFamily = CascadiaMono,
                        fontSize = 12.sp,
                        color = TextMuted,
                    )
                }
                Switch(
                    checked = s.appLockEnabled,
                    onCheckedChange = { viewModel.toggleAppLock(it) },
                    colors = SwitchDefaults.colors(
                        checkedThumbColor = Accent,
                        checkedTrackColor = Accent.copy(alpha = 0.3f),
                        uncheckedThumbColor = TextMuted,
                        uncheckedTrackColor = Border,
                    ),
                )
            }
        }

        Spacer(Modifier.height(24.dp))

        Button(
            onClick = { viewModel.export(context) },
            enabled = !s.isExporting,
            modifier = Modifier.fillMaxWidth().height(48.dp),
            shape = RoundedCornerShape(8.dp),
            colors = ButtonDefaults.buttonColors(containerColor = Surface),
        ) {
            Text(
                text = if (s.isExporting) "Exporting…" else "Export all data (JSON)",
                fontFamily = CascadiaMono,
                fontSize = 14.sp,
                color = TextPrimary,
            )
        }

        Spacer(Modifier.height(16.dp))

        Button(
            onClick = { viewModel.requestDelete() },
            enabled = !s.isDeleting,
            modifier = Modifier.fillMaxWidth().height(48.dp),
            shape = RoundedCornerShape(8.dp),
            colors = ButtonDefaults.buttonColors(
                containerColor = if (s.confirmDelete) Bad else Surface,
            ),
        ) {
            Text(
                text = when {
                    s.isDeleting -> "Deleting…"
                    s.confirmDelete -> "Confirm: delete everything"
                    else -> "Delete my account and data"
                },
                fontFamily = CascadiaMono,
                fontSize = 14.sp,
                color = if (s.confirmDelete) TextPrimary else Bad,
            )
        }

        if (s.confirmDelete && !s.isDeleting) {
            Spacer(Modifier.height(8.dp))
            Button(
                onClick = { viewModel.cancelDelete() },
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(8.dp),
                colors = ButtonDefaults.buttonColors(containerColor = Bg),
            ) {
                Text("Cancel", fontFamily = CascadiaMono, fontSize = 13.sp, color = TextMuted)
            }
        }

        if (s.message != null) {
            Spacer(Modifier.height(16.dp))
            Text(
                text = s.message!!,
                fontFamily = CascadiaMono,
                fontSize = 13.sp,
                color = if (s.message!!.startsWith("Export")) Good else Bad,
            )
        }
    }
}
