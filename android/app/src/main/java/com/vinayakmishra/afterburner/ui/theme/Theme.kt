package com.vinayakmishra.afterburner.ui.theme

import android.app.Activity
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.enableEdgeToEdge
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.SideEffect
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalView

private val AfterburnerColorScheme = darkColorScheme(
    primary = Accent,
    secondary = Signal,
    tertiary = Good,
    background = Bg,
    surface = Surface,
    surfaceVariant = Surface2,
    onPrimary = TextPrimary,
    onSecondary = TextPrimary,
    onBackground = TextPrimary,
    onSurface = TextPrimary,
    onSurfaceVariant = TextMuted,
    outline = Border,
    error = Bad,
)

@Composable
fun AfterburnerTheme(content: @Composable () -> Unit) {
    val view = LocalView.current
    if (!view.isInEditMode) {
        SideEffect {
            val activity = view.context as ComponentActivity
            activity.enableEdgeToEdge(
                statusBarStyle = SystemBarStyle.dark(Bg.toArgb()),
                navigationBarStyle = SystemBarStyle.dark(Bg.toArgb()),
            )
        }
    }

    MaterialTheme(
        colorScheme = AfterburnerColorScheme,
        typography = AfterburnerTypography,
        content = content,
    )
}
