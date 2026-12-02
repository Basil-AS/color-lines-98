package io.github.basil_as.basillines.engine

import org.junit.Assert.*
import org.junit.Test

class PlayContextTest {
    private val code = "11vb3234243"
    private val legacy = GameRecord(100, 12345L, 30, 4, 20, true, 5, 2000L, ModeId.EASY)

    @Test fun fixedCodeMatchesWeb() {
        val c = PlayContext.encode("material", true, true,
            LookOverrides(Volume.GLOSSY, RingLevel.HIGH, ShapeSet.DIGITS, PaletteId.SOFT, BallSize.NORMAL, GridStyle.BOLD, CellShape.ROUND),
            CustomTheme.DEFAULT, true, true, "full", true, true)
        assertEquals(code, c)
        assertEquals("material", PlayContext.theme(c))
        assertTrue(PlayContext.describe(c).contains("grid=bold"))
        assertNull(PlayContext.sanitize("11vb9999999"))
        assertNull(PlayContext.sanitize("=cmd"))
    }
    @Test fun preservesOldRowsAndRestoresContext() {
        val rich = legacy.copy(context = code)
        assertEquals(GameStats.encodeHistory(listOf(legacy)), GameStats.encodeHistory(listOf(rich)))
        assertEquals(listOf(rich), GameStats.attachContexts(GameStats.decodeHistory(GameStats.encodeHistory(listOf(rich))), GameStats.encodeContexts(listOf(rich))))
        assertEquals(listOf(legacy), GameStats.attachContexts(listOf(legacy), "bad JSON"))
        val measured = legacy.copy(cog = Cognition.of(List(CogKey.entries.size) { 1L }))
        assertEquals(listOf(measured.copy(context = code)), Backups.mergeHistories(listOf(rich), listOf(measured)))
        assertEquals(listOf(measured.copy(context = code)), Backups.mergeHistories(listOf(measured), listOf(rich)))
        assertTrue(Backups.toCsv(listOf(rich)).contains("material," + code))
    }
}
