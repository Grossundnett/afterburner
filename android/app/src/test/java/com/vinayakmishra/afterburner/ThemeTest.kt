package com.vinayakmishra.afterburner

import com.vinayakmishra.afterburner.core.DesignTokens
import org.junit.Assert.assertEquals
import org.junit.Test

class ThemeTest {
    @Test
    fun bgColorMatchesToken() {
        assertEquals(0xFF05070A, DesignTokens.BG)
    }

    @Test
    fun accentColorMatchesToken() {
        assertEquals(0xFFFF2E4DL, DesignTokens.ACCENT)
    }
}
