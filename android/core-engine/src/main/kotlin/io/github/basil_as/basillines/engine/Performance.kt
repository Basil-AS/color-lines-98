package io.github.basil_as.basillines.engine

data class PerformanceRow(
    val key: String, val games: Int, val median: Double, val q1: Double, val q3: Double, val best: Int,
    val pointsPerMove: Double?, val pointsPerMinute: Double?, val decisionMs: Double?,
    val timedCoverage: Double?, val dangerPer100: Double?
)
data class RecentPerformance(val previous: Double, val latest: Double, val n: Int)
data class ModePerformance(
    val mode: ModeId, val all: PerformanceRow, val abandoned: Int, val known: Int,
    val recent: RecentPerformance?, val themes: List<PerformanceRow>, val configurations: List<PerformanceRow>
)

object Performance {
    fun quantile(sorted: List<Int>, p: Double): Double {
        if (sorted.isEmpty()) return 0.0
        val x = (sorted.size - 1) * p
        val i = x.toInt()
        return sorted[i] + (sorted[minOf(i + 1, sorted.lastIndex)].toDouble() - sorted[i]) * (x - i)
    }
    private fun ratio(a: Long, b: Long, scale: Double = 1.0): Double? = if (b > 0) a.toDouble() * scale / b else null

    private fun row(key: String, games: List<GameRecord>): PerformanceRow {
        val scores = games.map { it.score }.sorted()
        val observed = games.filter { it.cog != null }
        val timed = games.filter { it.durationMs > 0 }
        val executed = observed.sumOf { it.moves.toLong() + it.cog!![CogKey.UNDO] }
        return PerformanceRow(key, games.size, quantile(scores, 0.5), quantile(scores, 0.25), quantile(scores, 0.75), scores.lastOrNull() ?: 0,
            ratio(games.sumOf { it.score.toLong() }, games.sumOf { it.moves.toLong() }),
            ratio(timed.sumOf { it.score.toLong() }, timed.sumOf { it.durationMs }, 60000.0),
            ratio(observed.sumOf { it.cog!![CogKey.THINK] }, observed.sumOf { it.cog!![CogKey.TM] }),
            ratio(observed.sumOf { it.cog!![CogKey.TM] }, executed, 100.0),
            ratio(observed.sumOf { it.cog!![CogKey.DANGER] }, executed, 100.0))
    }
    private fun groups(games: List<GameRecord>, key: (GameRecord) -> String?): List<PerformanceRow> =
        games.mapNotNull { g -> key(g)?.let { it to g } }.groupBy({ it.first }, { it.second })
            .map { (k, gs) -> row(k, gs) }.sortedWith(compareByDescending<PerformanceRow> { it.games }.thenBy { it.key })

    /** Compare completed games within a mode; unknown contexts remain unknown. */
    fun report(history: List<GameRecord>): List<ModePerformance> = ModeId.entries.mapNotNull { mode ->
        val all = history.filter { it.mode == mode }
        if (all.isEmpty()) return@mapNotNull null
        val games = all.filter { it.completed }.sortedBy { it.endedAt }
        val n = 20
        val recent = if (games.size >= n * 2) RecentPerformance(
            row("", games.takeLast(n * 2).take(n)).median, row("", games.takeLast(n)).median, n) else null
        ModePerformance(mode, row(mode.id, games), all.size - games.size, games.count { PlayContext.sanitize(it.context) != null }, recent,
            groups(games) { PlayContext.theme(it.context) }, groups(games) { PlayContext.sanitize(it.context) })
    }
}
