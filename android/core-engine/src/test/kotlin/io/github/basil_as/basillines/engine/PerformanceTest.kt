package io.github.basil_as.basillines.engine

import org.junit.Assert.*
import org.junit.Test

class PerformanceTest {
    private fun game(score: Int, at: Int) = GameRecord(score, at.toLong(), 20, 1, 5, true, 5, 60000L, ModeId.EASY)
    @Test fun quantilesAndCoverage() {
        val r = Performance.report(listOf(game(10, 1), game(20, 2).copy(context = "11vb3234243"), game(30, 3), game(10000, 4),
            game(999, 5).copy(completed = false), game(500, 6).copy(mode = ModeId.CLASSIC))).first { it.mode == ModeId.EASY }
        assertEquals(25.0, r.all.median, 0.0)
        assertEquals(17.5, r.all.q1, 0.0)
        assertEquals(2522.5, r.all.q3, 0.0)
        assertEquals(1, r.abandoned)
        assertEquals(1, r.known)
        assertEquals("material", r.themes.first().key)
        assertNull(r.all.decisionMs)
    }
    @Test fun adjacentWindows() {
        val r = Performance.report((0 until 40).map { game(if (it < 20) 100 else 200, it) }).single()
        assertEquals(RecentPerformance(100.0, 200.0, 20), r.recent)
    }
}
