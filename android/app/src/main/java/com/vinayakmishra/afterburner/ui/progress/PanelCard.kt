package com.vinayakmishra.afterburner.ui.progress

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.vinayakmishra.afterburner.ui.theme.Border
import com.vinayakmishra.afterburner.ui.theme.CascadiaMono
import com.vinayakmishra.afterburner.ui.theme.Surface
import com.vinayakmishra.afterburner.ui.theme.TextMuted
import com.vinayakmishra.afterburner.ui.theme.TextPrimary

@Composable
fun PanelCard(
    title: String,
    accentColor: Color,
    modifier: Modifier = Modifier,
    content: @Composable () -> Unit,
) {
    val shape = RoundedCornerShape(12.dp)
    Column(
        modifier = modifier
            .fillMaxWidth()
            .clip(shape)
            .background(Surface)
            .border(1.dp, Border, shape)
            .padding(16.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Spacer(
                Modifier
                    .width(3.dp)
                    .height(14.dp)
                    .background(accentColor, RoundedCornerShape(2.dp)),
            )
            Spacer(Modifier.width(8.dp))
            Text(
                text = title,
                fontFamily = CascadiaMono,
                fontWeight = FontWeight.SemiBold,
                fontSize = 12.sp,
                color = TextMuted,
                letterSpacing = 1.sp,
            )
        }
        Spacer(Modifier.height(12.dp))
        content()
    }
}

@Composable
fun HeroNumber(value: String, unit: String = "", color: Color = TextPrimary) {
    Row(verticalAlignment = Alignment.Bottom) {
        Text(
            text = value,
            fontFamily = CascadiaMono,
            fontWeight = FontWeight.Bold,
            fontSize = 28.sp,
            color = color,
        )
        if (unit.isNotEmpty()) {
            Spacer(Modifier.width(4.dp))
            Text(
                text = unit,
                fontFamily = CascadiaMono,
                fontSize = 13.sp,
                color = TextMuted,
                modifier = Modifier.padding(bottom = 4.dp),
            )
        }
    }
}

@Composable
fun SubLabel(text: String) {
    Text(
        text = text,
        fontFamily = CascadiaMono,
        fontSize = 12.sp,
        color = TextMuted,
    )
}
