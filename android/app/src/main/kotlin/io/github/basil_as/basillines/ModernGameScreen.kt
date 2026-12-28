package io.github.basil_as.basillines

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.SubcomposeLayout
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import io.github.basil_as.basillines.engine.BallColor
import io.github.basil_as.basillines.engine.Point
import kotlin.math.roundToInt

/** The board stays fixed while supporting information can scroll in short windows. */
@Composable
internal fun ModernGameScreen(
    palette: Palette,
    score: Int,
    best: Int,
    nextColors: List<BallColor>,
    canUndo: Boolean,
    soundEnabled: Boolean,
    snapshot: BoardSnapshot,
    onCellTap: (Point) -> Unit,
    onUndo: () -> Unit,
    onNewGame: () -> Unit,
    onStats: () -> Unit,
    onSettings: () -> Unit,
    onHelp: () -> Unit,
    onToggleSound: () -> Unit,
    extras: GameExtras,
    trainingPanel: (@Composable () -> Unit)? = null,
    layoutScores: Pair<Int, Int>? = null
) {
    val header: @Composable () -> Unit = {
        ModernHeader(palette, score, best, nextColors, extras)
    }
    val measuredHeaderContent: @Composable () -> Unit = {
        if (layoutScores != null) ModernHeader(palette, layoutScores.first, layoutScores.second, nextColors, extras)
        else header()
    }
    val dock: @Composable () -> Unit = {
        ModernDock(
            palette, canUndo, soundEnabled, onUndo, onNewGame, onStats,
            onSettings, onHelp, onToggleSound, extras
        )
    }
    SubcomposeLayout(
        Modifier.fillMaxSize().background(palette.background)
            .windowInsetsPadding(WindowInsets.safeDrawing)
    ) { constraints ->
        val width = constraints.maxWidth
        val height = constraints.maxHeight
        // Measure the stacked candidate before selecting either arrangement. An estimated
        // header can otherwise make a smaller side layout win near the window-size boundary.
        val stackPadding = (minOf(4f, width / density / 2, height / density / 2) * density).roundToInt()
        val stackWidth = (width - 2 * stackPadding).coerceAtLeast(0)
        val stackHeight = (height - 2 * stackPadding).coerceAtLeast(0)
        val measuredHeader = subcompose("header-probe") {
            Column(Modifier.clearAndSetSemantics {}.fillMaxWidth().verticalScroll(rememberScrollState())) { measuredHeaderContent() }
        }.single().measure(
            Constraints(
                minWidth = stackWidth, maxWidth = stackWidth,
                maxHeight = stackHeight / 3
            )
        )
        val measuredDock = subcompose("dock-probe") {
            Column(Modifier.clearAndSetSemantics {}.fillMaxWidth().verticalScroll(rememberScrollState())) { dock() }
        }.single().measure(
            Constraints(
                minWidth = stackWidth, maxWidth = stackWidth,
                maxHeight = stackHeight / 3
            )
        )
        val initial = adaptiveGameLayout(
            width / density, height / density, fontScale,
            measuredHeader.height / density, measuredDock.height / density
        )
        val padding = (initial.padding * density).roundToInt()
        val gap = (initial.gap * density).roundToInt()
        val innerWidth = (width - 2 * padding).coerceAtLeast(0)
        val innerHeight = (height - 2 * padding).coerceAtLeast(0)

        if (initial.sideBySide) {
            val boardSize = (initial.boardSize * density).roundToInt().coerceAtMost(innerHeight)
            val panelWidth = (initial.panelWidth * density).roundToInt()
                .coerceAtMost((innerWidth - boardSize - gap).coerceAtLeast(0))
            val board = subcompose("board") {
                ModernBoard(snapshot, palette, onCellTap, extras)
            }.single().measure(Constraints.fixed(boardSize, boardSize))
            val panel = subcompose("panel") {
                if (trainingPanel != null) {
                    Box(Modifier.fillMaxSize().testTag("adaptive-game-panel")) { trainingPanel() }
                } else {
                    Column(
                        Modifier.fillMaxSize().testTag("adaptive-game-panel")
                            .verticalScroll(rememberScrollState()),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        ModernHeader(palette, score, best, nextColors, extras, sidePanel = true)
                        ModernDock(
                            palette, canUndo, soundEnabled, onUndo, onNewGame, onStats,
                            onSettings, onHelp, onToggleSound, extras, sidePanel = true
                        )
                    }
                }
            }.single().measure(Constraints.fixed(panelWidth, innerHeight))
            layout(width, height) {
                val start = ((width - boardSize - gap - panelWidth) / 2).coerceAtLeast(padding)
                board.placeRelative(start, (height - boardSize) / 2)
                panel.placeRelative(start + boardSize + gap, padding)
            }
        } else {
            val headerPlaceable = subcompose("header") {
                Column(Modifier.fillMaxWidth().verticalScroll(rememberScrollState())) { header() }
            }.single().measure(
                if (layoutScores != null) Constraints.fixed(stackWidth, measuredHeader.height)
                else Constraints(minWidth = stackWidth, maxWidth = stackWidth, maxHeight = stackHeight / 3)
            )
            val dockPlaceable = subcompose("dock") {
                if (trainingPanel != null) Box(Modifier.fillMaxSize()) { trainingPanel() }
                else Column(Modifier.fillMaxWidth().verticalScroll(rememberScrollState())) { dock() }
            }.single().measure(
                if (trainingPanel != null) Constraints.fixed(stackWidth, measuredDock.height)
                else Constraints(minWidth = stackWidth, maxWidth = stackWidth, maxHeight = stackHeight / 3)
            )
            val available = (innerHeight - headerPlaceable.height - dockPlaceable.height - 2 * gap).coerceAtLeast(0)
            val boardSize = (initial.boardSize * density).roundToInt()
                .coerceIn(0, minOf(innerWidth, available))
            val board = subcompose("board") {
                ModernBoard(snapshot, palette, onCellTap, extras)
            }.single().measure(Constraints.fixed(boardSize, boardSize))
            layout(width, height) {
                headerPlaceable.placeRelative(padding, padding)
                board.placeRelative(
                    (width - boardSize) / 2,
                    padding + headerPlaceable.height + gap + (available - boardSize) / 2
                )
                dockPlaceable.placeRelative(padding, height - padding - dockPlaceable.height)
            }
        }
    }
}

private fun modernCardShape(palette: Palette) =
    RoundedCornerShape(if (palette.square) 4.dp else 12.dp)

private fun modernPillShape(palette: Palette) =
    RoundedCornerShape(if (palette.square) 4.dp else 999.dp)

private fun modernBorderColor(palette: Palette, strong: Boolean = false): Color {
    val highContrast = palette.panel == palette.background
    val alpha = when {
        highContrast -> if (strong) 0.72f else 0.48f
        strong -> if (palette.dark) 0.16f else 0.14f
        else -> if (palette.dark) 0.10f else 0.09f
    }
    return palette.text.copy(alpha = alpha)
}

@Composable
private fun ModernBoard(snapshot: BoardSnapshot, palette: Palette, onCellTap: (Point) -> Unit, extras: GameExtras) {
    Box(Modifier.fillMaxSize().testTag("adaptive-game-board")) {
        BoardView(
            snapshot, palette, onCellTap, Modifier.fillMaxSize(),
            fx = extras.fx, level = extras.level, danger = extras.danger
        )
    }
}

@Composable
private fun ModernHeader(
    palette: Palette,
    score: Int,
    best: Int,
    nextColors: List<BallColor>,
    extras: GameExtras,
    sidePanel: Boolean = false
) {
    BoxWithConstraints(Modifier.fillMaxWidth()) {
        val narrowHeader = maxWidth < 300.dp
        Column(Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            val separateScore = (sidePanel && narrowHeader) || score >= 10000 || best >= 10000 || LocalDensity.current.fontScale > 1.4f
            if (separateScore) {
                ModernScore(stringResource(R.string.hud_score), score, palette, Modifier.fillMaxWidth(), primary = true)
                Row(
                    Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    ModernScore(stringResource(R.string.hud_best), best, palette, Modifier.weight(1f))
                    ModernNext(palette, nextColors, Modifier.weight(0.95f))
                }
            } else {
                Row(
                    Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    ModernScore(stringResource(R.string.hud_score), score, palette, Modifier.weight(1f), primary = true)
                    ModernScore(stringResource(R.string.hud_best), best, palette, Modifier.weight(1f))
                    ModernNext(palette, nextColors, Modifier.weight(1.15f))
                }
            }
            // Mode, timer and goals pills stay on one clean horizontal strip; scrolls only if text scale demands it.
            Row(
                Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(6.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                ModernPill(
                    palette = palette,
                    label = extras.modeLabel,
                    onClick = extras.onChangeMode,
                    trailing = { ModeDots(extras.mode, Modifier.padding(start = 6.dp)) }
                )
                if (extras.clock != null) {
                    val clockDescription = stringResource(R.string.mode_timeLeft, extras.clock)
                    Surface(
                        shape = modernPillShape(palette),
                        color = palette.accent.copy(alpha = if (palette.dark) 0.16f else 0.12f),
                        border = BorderStroke(1.dp, palette.accent.copy(alpha = 0.35f)),
                        modifier = Modifier.heightIn(min = 36.dp).semantics { contentDescription = clockDescription }
                    ) {
                        Box(Modifier.padding(horizontal = 12.dp, vertical = 6.dp), contentAlignment = Alignment.Center) {
                            Text(
                                extras.clock,
                                color = palette.accent,
                                fontSize = 15.sp,
                                fontWeight = FontWeight.Bold,
                                maxLines = 1,
                                style = LocalTextStyle.current.copy(
                                    fontFamily = FontFamily.Monospace,
                                    fontFeatureSettings = "tnum"
                                )
                            )
                        }
                    }
                }
                if (extras.goalsLabel.isNotEmpty()) {
                    ModernPill(
                        palette = palette,
                        label = extras.goalsLabel,
                        onClick = extras.onGoals,
                        icon = AppIcons.Flag,
                        tinted = true
                    )
                }
            }
        }
    }
}

@Composable
private fun ModernPill(
    palette: Palette,
    label: String,
    onClick: () -> Unit,
    icon: ImageVector? = null,
    tinted: Boolean = false,
    trailing: (@Composable () -> Unit)? = null
) {
    val container = if (tinted) {
        palette.accent.copy(alpha = if (palette.dark) 0.15f else 0.11f)
    } else {
        palette.panel
    }
    val borderColor = if (tinted) {
        palette.accent.copy(alpha = if (palette.dark) 0.36f else 0.28f)
    } else {
        modernBorderColor(palette)
    }
    TextButton(
        onClick = onClick,
        modifier = Modifier.heightIn(min = 36.dp).semantics { contentDescription = label },
        shape = modernPillShape(palette),
        border = BorderStroke(1.dp, borderColor),
        contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp),
        colors = ButtonDefaults.textButtonColors(
            containerColor = container,
            contentColor = palette.text
        )
    ) {
        if (icon != null) {
            Icon(icon, contentDescription = null, modifier = Modifier.size(16.dp), tint = palette.accent)
            Spacer(Modifier.width(6.dp))
        }
        Text(
            label,
            fontSize = 13.sp,
            fontWeight = FontWeight.SemiBold,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis
        )
        trailing?.invoke()
    }
}

@Composable
private fun ModernScore(label: String, value: Int, palette: Palette, modifier: Modifier, primary: Boolean = false) {
    val ledCard = palette.ballStyle == BallStyle.SPRITE
    val cardBg = if (ledCard) palette.statBackground else palette.panel
    val labelColor = if (ledCard) palette.statLabel else palette.textMuted
    val valueColor = when {
        primary -> palette.statValue
        ledCard -> palette.statValue.copy(alpha = 0.88f)
        else -> palette.text
    }
    Surface(
        modifier = modifier.heightIn(min = 58.dp).semantics(mergeDescendants = true) {
            if (primary) liveRegion = LiveRegionMode.Polite
        },
        shape = modernCardShape(palette),
        color = cardBg,
        border = BorderStroke(1.dp, modernBorderColor(palette))
    ) {
        Column(
            Modifier.fillMaxWidth().padding(horizontal = 10.dp, vertical = 7.dp),
            verticalArrangement = Arrangement.spacedBy(2.dp)
        ) {
            Text(
                label,
                color = labelColor,
                fontSize = 11.sp,
                lineHeight = 13.sp,
                letterSpacing = 0.2.sp,
                fontWeight = FontWeight.SemiBold,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
            val measurer = rememberTextMeasurer()
            BoxWithConstraints(Modifier.fillMaxWidth()) {
                val nominal = if (primary) 24.sp else 21.sp
                val style = LocalTextStyle.current.copy(
                    fontSize = nominal,
                    lineHeight = 26.sp,
                    fontWeight = if (primary) FontWeight.ExtraBold else FontWeight.Bold,
                    fontFamily = if (palette.square || ledCard) FontFamily.Monospace else FontFamily.Default,
                    fontFeatureSettings = "tnum"
                )
                val text = value.toString()
                val natural = measurer.measure(text, style, maxLines = 1, softWrap = false).size.width
                val available = with(LocalDensity.current) { maxWidth.toPx() }
                val fit = ((available - 2f).coerceAtLeast(0f) / natural.coerceAtLeast(1)).coerceIn(.01f, 1f)
                // Scores are information, never abbreviated by an ellipsis. The surrounding
                // composition gives long values a full row; fit only handles the final pixels.
                Text(
                    text,
                    modifier = Modifier.fillMaxWidth(),
                    color = valueColor,
                    style = style.copy(fontSize = nominal * fit),
                    maxLines = 1,
                    softWrap = false
                )
            }
        }
    }
}

@Composable
private fun ModernNext(palette: Palette, colors: List<BallColor>, modifier: Modifier) {
    val description = stringResource(R.string.next_label, colors.map { colorLabel(it) }.joinToString(", "))
    val sprites = rememberSprites(palette)
    val measurer = rememberTextMeasurer()
    val ledCard = palette.ballStyle == BallStyle.SPRITE
    val cardBg = if (ledCard) palette.statBackground else palette.panel
    val labelColor = if (ledCard) palette.statLabel else palette.textMuted
    Surface(
        modifier = modifier.heightIn(min = 58.dp).semantics(mergeDescendants = true) {
            contentDescription = description
        },
        shape = modernCardShape(palette),
        color = cardBg,
        border = BorderStroke(1.dp, modernBorderColor(palette))
    ) {
        Column(
            Modifier.fillMaxWidth().padding(horizontal = 10.dp, vertical = 7.dp),
            verticalArrangement = Arrangement.spacedBy(2.dp)
        ) {
            Text(
                stringResource(R.string.hud_next),
                color = labelColor,
                fontSize = 11.sp,
                lineHeight = 13.sp,
                letterSpacing = 0.2.sp,
                fontWeight = FontWeight.SemiBold,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
            Canvas(Modifier.fillMaxWidth().height(26.dp)) {
                val count = colors.size.coerceAtLeast(1)
                val step = minOf(26.dp.toPx(), size.width / count)
                val startX = ((size.width - step * count) / 2f).coerceAtLeast(0f)
                colors.forEachIndexed { index, ball ->
                    drawBall(
                        palette, sprites, ball,
                        Offset(startX + step * (index + 0.5f), size.height / 2f),
                        minOf(step, size.height) * 0.40f,
                        measurer = measurer
                    )
                }
            }
        }
    }
}

/**
 * Control deck synchronized with Web Modern:
 * Primary row: Undo | Hint (or Result on game over) | New game (accent CTA).
 * Secondary row: Statistics | Sound | Settings | Rules and info.
 * Never leaves an orphan button in either portrait or landscape.
 */
@Composable
private fun ModernDock(
    palette: Palette,
    canUndo: Boolean,
    soundEnabled: Boolean,
    onUndo: () -> Unit,
    onNewGame: () -> Unit,
    onStats: () -> Unit,
    onSettings: () -> Unit,
    onHelp: () -> Unit,
    onToggleSound: () -> Unit,
    extras: GameExtras,
    sidePanel: Boolean = false
) {
    val undoCmd = ModernCommand(stringResource(R.string.btn_undo), AppIcons.Undo, onUndo, enabled = canUndo)
    val assistCmd = if (extras.gameOver) {
        ModernCommand(
            stringResource(R.string.gameover_result) + extras.resultBadge.let { if (it.isEmpty()) "" else " $it" },
            AppIcons.Flag,
            extras.onShowResult
        )
    } else {
        ModernCommand(
            stringResource(R.string.btn_hint, extras.hintsLeft.toString()),
            AppIcons.Lightbulb,
            extras.onHint,
            enabled = extras.hintsLeft > 0,
            displayLabel = stringResource(R.string.btn_hint_short, extras.hintsLeft.toString())
        )
    }
    val newGameCmd = ModernCommand(
        stringResource(R.string.btn_newGame),
        AppIcons.Refresh,
        onNewGame,
        emphasis = true
    )
    val primary = listOf(undoCmd, assistCmd, newGameCmd)
    val secondary = listOf(
        ModernCommand(stringResource(R.string.btn_stats), AppIcons.BarChart, onStats, secondary = true),
        ModernCommand(
            stringResource(if (soundEnabled) R.string.btn_mute else R.string.btn_unmute),
            if (soundEnabled) AppIcons.VolumeUp else AppIcons.VolumeOff,
            onToggleSound,
            displayLabel = stringResource(if (soundEnabled) R.string.btn_sound_on else R.string.btn_sound_off),
            secondary = true
        ),
        ModernCommand(stringResource(R.string.btn_settings), AppIcons.Settings, onSettings, secondary = true),
        ModernCommand(stringResource(R.string.btn_help), AppIcons.Help, onHelp, secondary = true)
    )

    val fontScale = LocalDensity.current.fontScale
    BoxWithConstraints(Modifier.fillMaxWidth()) {
        val dockWidth = maxWidth
        val compactUtilityRow = !sidePanel && fontScale <= 1.15f && dockWidth >= 300.dp
        val wideSidePanel = sidePanel && fontScale <= 1.35f && dockWidth >= 280.dp

        Column(Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            if (sidePanel && !wideSidePanel) {
                // Narrow or large-font landscape rail: full-width primary CTA + balanced 2-column rows (no orphan).
                ModernAction(palette, newGameCmd, Modifier.fillMaxWidth())
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    ModernAction(palette, undoCmd, Modifier.weight(1f))
                    ModernAction(palette, assistCmd, Modifier.weight(1f))
                }
                secondary.chunked(2).forEach { pair ->
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        pair.forEach { cmd -> ModernAction(palette, cmd, Modifier.weight(1f)) }
                    }
                }
            } else {
                // Primary 3-button row: Undo | Hint (or Result) | New game.
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    primary.forEach { cmd ->
                        ModernAction(
                            palette,
                            cmd,
                            Modifier.weight(1f),
                            vertical = !sidePanel && dockWidth < 340.dp
                        )
                    }
                }
                if (compactUtilityRow) {
                    // Portrait compact 4-column utility bar: saves vertical space for a larger board.
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        secondary.forEach { cmd ->
                            ModernAction(palette, cmd, Modifier.weight(1f), vertical = true)
                        }
                    }
                } else {
                    // Landscape side panel or large-font portrait: balanced 2x2 utility grid.
                    secondary.chunked(2).forEach { pair ->
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            pair.forEach { cmd -> ModernAction(palette, cmd, Modifier.weight(1f)) }
                        }
                    }
                }
            }
        }
    }
}

private data class ModernCommand(
    val label: String,
    val icon: ImageVector,
    val onClick: () -> Unit,
    val enabled: Boolean = true,
    val emphasis: Boolean = false,
    val secondary: Boolean = false,
    val displayLabel: String = label
)

@Composable
private fun ModernAction(
    palette: Palette,
    command: ModernCommand,
    modifier: Modifier = Modifier,
    vertical: Boolean = false
) {
    val containerColor = when {
        command.emphasis -> palette.accent
        command.secondary -> if (palette.dark) palette.panel.copy(alpha = 0.72f) else palette.chip
        else -> palette.panel
    }
    val contentColor = when {
        command.emphasis -> palette.onAccent
        command.secondary -> palette.text
        else -> palette.text
    }
    val iconTint = when {
        !command.enabled -> palette.textMuted.copy(alpha = 0.6f)
        command.emphasis -> palette.onAccent
        command.secondary -> palette.textMuted
        else -> palette.accent
    }
    val borderColor = when {
        command.emphasis && command.enabled -> palette.accent
        command.secondary -> modernBorderColor(palette, strong = false)
        else -> modernBorderColor(palette, strong = true)
    }

    TextButton(
        onClick = command.onClick,
        enabled = command.enabled,
        modifier = modifier.heightIn(min = 48.dp).semantics { contentDescription = command.label },
        shape = modernCardShape(palette),
        border = BorderStroke(1.dp, borderColor),
        contentPadding = PaddingValues(
            horizontal = if (vertical) 4.dp else 10.dp,
            vertical = if (vertical) 6.dp else 8.dp
        ),
        colors = ButtonDefaults.textButtonColors(
            containerColor = containerColor,
            contentColor = contentColor,
            disabledContentColor = palette.textMuted.copy(alpha = 0.65f),
            disabledContainerColor = palette.chip.copy(alpha = 0.65f)
        )
    ) {
        if (vertical) {
            Column(
                Modifier.fillMaxWidth(),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(2.dp)
            ) {
                Icon(command.icon, contentDescription = null, modifier = Modifier.size(18.dp), tint = iconTint)
                Text(
                    command.displayLabel,
                    fontSize = 11.sp,
                    lineHeight = 13.sp,
                    fontWeight = if (command.emphasis) FontWeight.Bold else FontWeight.Medium,
                    textAlign = TextAlign.Center,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }
        } else {
            Row(
                Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(6.dp, Alignment.CenterHorizontally)
            ) {
                Icon(command.icon, contentDescription = null, modifier = Modifier.size(18.dp), tint = iconTint)
                Text(
                    command.displayLabel,
                    fontSize = 13.sp,
                    lineHeight = 16.sp,
                    fontWeight = if (command.emphasis) FontWeight.Bold else FontWeight.Medium,
                    textAlign = TextAlign.Center,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }
        }
    }
}
