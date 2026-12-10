package com.vinayakmishra.afterburner.ui.home

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.vinayakmishra.afterburner.ui.theme.Accent
import com.vinayakmishra.afterburner.ui.theme.Bg
import com.vinayakmishra.afterburner.ui.theme.CascadiaMono
import com.vinayakmishra.afterburner.ui.theme.Surface
import com.vinayakmishra.afterburner.ui.theme.TextMuted
import com.vinayakmishra.afterburner.ui.theme.TextPrimary

@Composable
fun HomeScreen(userEmail: String?, onSignOut: () -> Unit, onQuickLog: () -> Unit, onProgress: () -> Unit, onRaces: () -> Unit, onHealthConnect: () -> Unit, onAccount: () -> Unit) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Bg)
            .padding(24.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
    ) {
        Text(
            text = "AFTERBURNER",
            fontFamily = CascadiaMono,
            fontWeight = FontWeight.Bold,
            fontSize = 24.sp,
            color = Accent,
            letterSpacing = 4.sp,
        )

        Spacer(Modifier.height(8.dp))

        if (userEmail != null) {
            Text(
                text = userEmail,
                fontFamily = CascadiaMono,
                fontSize = 13.sp,
                color = TextMuted,
            )
        }

        Spacer(Modifier.height(40.dp))

        Button(
            onClick = onQuickLog,
            modifier = Modifier.fillMaxWidth().height(52.dp),
            shape = RoundedCornerShape(8.dp),
            colors = ButtonDefaults.buttonColors(containerColor = Accent),
        ) {
            Text(
                text = "Log today",
                fontFamily = CascadiaMono,
                fontWeight = FontWeight.SemiBold,
                fontSize = 15.sp,
                color = TextPrimary,
            )
        }

        Spacer(Modifier.height(12.dp))

        Button(
            onClick = onProgress,
            modifier = Modifier.fillMaxWidth().height(44.dp),
            shape = RoundedCornerShape(8.dp),
            colors = ButtonDefaults.buttonColors(containerColor = Surface),
        ) {
            Text(
                text = "Progress",
                fontFamily = CascadiaMono,
                fontSize = 14.sp,
                color = TextPrimary,
            )
        }

        Spacer(Modifier.height(8.dp))

        Button(
            onClick = onRaces,
            modifier = Modifier.fillMaxWidth().height(44.dp),
            shape = RoundedCornerShape(8.dp),
            colors = ButtonDefaults.buttonColors(containerColor = Surface),
        ) {
            Text(
                text = "Races & updates",
                fontFamily = CascadiaMono,
                fontSize = 14.sp,
                color = TextPrimary,
            )
        }

        Spacer(Modifier.height(8.dp))

        Button(
            onClick = onHealthConnect,
            modifier = Modifier.fillMaxWidth().height(44.dp),
            shape = RoundedCornerShape(8.dp),
            colors = ButtonDefaults.buttonColors(containerColor = Surface),
        ) {
            Text(
                text = "Health Connect",
                fontFamily = CascadiaMono,
                fontSize = 14.sp,
                color = TextPrimary,
            )
        }

        Spacer(Modifier.height(8.dp))

        Button(
            onClick = onAccount,
            modifier = Modifier.fillMaxWidth().height(44.dp),
            shape = RoundedCornerShape(8.dp),
            colors = ButtonDefaults.buttonColors(containerColor = Surface),
        ) {
            Text(
                text = "Your data",
                fontFamily = CascadiaMono,
                fontSize = 14.sp,
                color = TextPrimary,
            )
        }

        Spacer(Modifier.height(16.dp))

        Button(
            onClick = onSignOut,
            shape = RoundedCornerShape(8.dp),
            colors = ButtonDefaults.buttonColors(containerColor = Surface),
        ) {
            Text(
                text = "Sign out",
                fontFamily = CascadiaMono,
                fontSize = 13.sp,
                color = TextPrimary,
            )
        }
    }
}
