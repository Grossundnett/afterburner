package com.vinayakmishra.afterburner.core

import org.junit.Assert.assertEquals
import org.junit.Test

class DesignTokensTest {
    @Test
    fun sportColorsMapCorrectly() {
        assertEquals(DesignTokens.Sports.RUN, DesignTokens.Sports.colorFor("run"))
        assertEquals(DesignTokens.Sports.CYCLING, DesignTokens.Sports.colorFor("cycling"))
        assertEquals(DesignTokens.Sports.SWIM, DesignTokens.Sports.colorFor("swim"))
        assertEquals(DesignTokens.Sports.GYM, DesignTokens.Sports.colorFor("gym"))
        assertEquals(DesignTokens.Sports.BODY, DesignTokens.Sports.colorFor("body"))
        assertEquals(DesignTokens.ACCENT, DesignTokens.Sports.colorFor("unknown"))
    }
}
