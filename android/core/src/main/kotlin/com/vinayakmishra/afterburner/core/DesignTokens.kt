package com.vinayakmishra.afterburner.core

object DesignTokens {
    // Colours — from design/tokens.json
    const val BG = 0xFF05070A
    const val SURFACE = 0xFF0D1117
    const val SURFACE_2 = 0xFF141B22
    const val BORDER = 0xFF1C2530
    const val TEXT = 0xFFE7ECF2
    const val TEXT_MUTED = 0xFF5E6B78
    const val ACCENT = 0xFFFF2E4D
    const val SIGNAL = 0xFFFF7A1A
    const val GOOD = 0xFF4ADE80
    const val WARN = 0xFFFBBF24
    const val BAD = 0xFFF87171

    object Sports {
        const val RUN = 0xFFA3E635
        const val CYCLING = 0xFF2DB1FF
        const val SWIM = 0xFF4ECDC4
        const val GYM = 0xFFA78BFA
        const val BODY = 0xFF8FA3B8
        const val DISCIPLINE = 0xFFFF4FA3

        fun colorFor(sport: String): Long = when (sport) {
            "run" -> RUN
            "cycling" -> CYCLING
            "swim" -> SWIM
            "gym" -> GYM
            "body" -> BODY
            "discipline" -> DISCIPLINE
            else -> ACCENT
        }
    }

    object Sizes {
        const val PAGE_TITLE = 26
        const val HERO_NUMBER = 34
        const val CARD_TITLE = 11
        const val BODY = 14
        const val UNIT = 14
        const val VERDICT = 13
        const val SUB_LINE = 12
        const val AXIS_LABEL = 10
        const val MONO_SMALL = 11
    }

    object Radii {
        const val CARD = 10
    }

    object Spacing {
        const val CARD_PADDING = 16
        const val CONTENT_GAP = 20
        const val CONTENT_PADDING_X = 28
    }
}
