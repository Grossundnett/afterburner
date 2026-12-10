package com.vinayakmishra.afterburner.ui.theme

import androidx.compose.material3.Typography
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import com.vinayakmishra.afterburner.R

val CascadiaMono = FontFamily(
    Font(R.font.cascadia_mono, FontWeight.Normal),
    Font(R.font.cascadia_mono_bold, FontWeight.Bold),
    Font(R.font.cascadia_mono_semibold, FontWeight.SemiBold),
)

val AfterburnerTypography = Typography(
    bodyLarge = TextStyle(
        fontSize = 14.sp,
        lineHeight = 20.sp,
        fontWeight = FontWeight.Normal,
        color = TextPrimary,
    ),
    bodyMedium = TextStyle(
        fontSize = 13.sp,
        lineHeight = 18.sp,
        fontWeight = FontWeight.Normal,
        color = TextMuted,
    ),
    headlineLarge = TextStyle(
        fontFamily = CascadiaMono,
        fontSize = 34.sp,
        fontWeight = FontWeight.SemiBold,
        letterSpacing = (-0.02).sp,
        color = TextPrimary,
    ),
    titleLarge = TextStyle(
        fontSize = 26.sp,
        fontWeight = FontWeight(650),
        letterSpacing = (-0.01).sp,
        color = TextPrimary,
    ),
    labelSmall = TextStyle(
        fontSize = 11.sp,
        fontWeight = FontWeight.SemiBold,
        letterSpacing = 1.54.sp,
        color = TextMuted,
    ),
)
