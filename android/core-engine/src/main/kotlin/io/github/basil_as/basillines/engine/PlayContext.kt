package io.github.basil_as.basillines.engine

/** Wire format v1: these orders are frozen independently of the UI picker. */
object PlayContext {
    private val themes = listOf("modern", "material", "neon", "synthwave", "ocean", "paper", "gameboy", "terminal", "contrast", "clear", "retro98", "spectrum", "meadow", "orchid", "custom", "lines98", "lines98plus", "colorlines92")
    private val keys = listOf("volume", "contrast", "shapes", "palette", "ballSize", "grid", "cells")
    private val options = listOf(
        listOf("flat", "soft", "glossy"), listOf("normal", "high", "max"), listOf("off", "shapes", "digits"),
        listOf("classic", "vivid", "distinct", "soft", "custom"), listOf("compact", "normal", "large"),
        listOf("plain", "none", "thin", "bold", "checker", "checkerLines", "dots"), listOf("square", "rounded", "round")
    )
    private val effects = listOf("off", "calm", "full")
    private val pattern = Regex("1[0-9a-h][0-9a-v][0-9ab][0-9]{7}(?:[0-9a-f]{8})?")
    private fun fingerprint(custom: CustomTheme): String {
        val values = listOf(custom.page, custom.board, custom.cell, custom.accent) + BallColor.entries.map { custom.balls[it] ?: CustomTheme.DEFAULT.balls.getValue(it) }
        val canonical = (if (custom.dark) "1" else "0") + values.joinToString("") { (it and 0xffffff).toString(16).padStart(6, '0') }
        var hash = 0x811c9dc5.toInt()
        for (c in canonical) hash = (hash xor c.code) * 0x01000193
        return hash.toUInt().toString(16).padStart(8, '0')
    }
    /** Settings at record time; the theme may have changed during the game. */
    fun encode(theme: String, night: Boolean, auto: Boolean, overrides: LookOverrides?, custom: CustomTheme,
               spawnPreview: Boolean, showNext: Boolean, effectsLevel: String, sound: Boolean,
               vibration: Boolean, android: Boolean = true): String {
        val t = themes.indexOf(theme)
        require(t >= 0)
        val flags = (if (night) 1 else 0) + (if (spawnPreview) 2 else 0) + (if (showNext) 4 else 0) +
            (if (android) 8 else 0) + (if (auto) 16 else 0)
        val media = effects.indexOf(effectsLevel) + (if (sound) 3 else 0) + (if (vibration) 6 else 0)
        val o = if (t >= 15) null else overrides
        val values = listOf(o?.volume?.id, o?.ring?.id, o?.shapes?.id, o?.palette?.id, o?.ballSize?.id, o?.grid?.id, o?.cells?.id)
        val digits = values.mapIndexed { i, v -> if (v == null) 0 else options[i].indexOf(v) + 1 }.joinToString("")
        val hasCustom = theme == "custom" || o?.palette == PaletteId.CUSTOM
        return "1" + t.toString(36) + flags.toString(36) + media.toString(36) + digits + (if (hasCustom) fingerprint(custom) else "")
    }
    fun sanitize(raw: Any?): String? {
        val code = raw as? String ?: return null
        if (!pattern.matches(code)) return null
        val digits = code.substring(4, 11)
        if (options.indices.any { digits[it].digitToInt() > options[it].size }) return null
        val t = code[1].digitToInt(36)
        if (t >= 15 && digits != "0000000") return null
        val custom = t == 14 || digits[3] == '5'
        return code.takeIf { it.length == (if (custom) 19 else 11) }
    }
    fun theme(code: String?): String? = sanitize(code)?.let { themes[it[1].digitToInt(36)] }
    fun describe(code: String): String {
        val valid = sanitize(code) ?: return ""
        val flags = valid[2].digitToInt(36)
        val media = valid[3].digitToInt(36)
        val out = mutableListOf(if (flags and 8 != 0) "Android" else "Web", if (flags and 1 != 0) "night" else "day",
            if (flags and 16 != 0) "auto" else "fixed", "preview=" + (if (flags and 2 != 0) 1 else 0),
            "next=" + (if (flags and 4 != 0) 1 else 0), "effects=" + effects[media % 3],
            "sound=" + ((media / 3) and 1), "vibration=" + (if (media >= 6) 1 else 0))
        keys.forEachIndexed { i, k -> val n = valid[4 + i].digitToInt(); if (n > 0) out += k + "=" + options[i][n - 1] }
        if (valid.length == 19) out += "custom=" + valid.substring(11)
        return out.joinToString(" · ")
    }
}
