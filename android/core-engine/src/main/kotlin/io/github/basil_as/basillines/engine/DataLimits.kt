package io.github.basil_as.basillines.engine

/** Cross-platform numeric and collection limits for stored and imported statistics. */
object DataLimits {
    const val MAX_COUNT = 100_000_000
    const val MAX_LONG_COUNT = 100_000_000_000L
    const val MAX_MILLIS = 8_999_999_999_999_999L
    const val MAX_ITEMS = 50_000
    const val MAX_HISTOGRAM_BARS = 200
    const val MAX_XP = MAX_COUNT * 17

    fun count(value: Long): Boolean = value in 0L..MAX_COUNT.toLong()
    fun longCount(value: Long): Boolean = value in 0L..MAX_LONG_COUNT
    fun millis(value: Long): Boolean = value in 0L..MAX_MILLIS

    fun addCount(left: Int, right: Int): Int = (left.toLong() + right.toLong()).coerceAtMost(MAX_COUNT.toLong()).toInt()
    fun addLongCount(left: Long, right: Long): Long = (left + right).coerceAtMost(MAX_LONG_COUNT)
    fun addMillis(left: Long, right: Long): Long = (left + right).coerceAtMost(MAX_MILLIS)
}
