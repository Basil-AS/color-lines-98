package io.github.basil_as.basillines

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.test.hasAnyAncestor
import androidx.compose.ui.test.hasTestTag
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.getUnclippedBoundsInRoot
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performSemanticsAction
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.text.TextLayoutResult
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import io.github.basil_as.basillines.engine.BallColor
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [26, 29, 35, 36, 37], qualifiers = "en-rUS-w1200dp-h900dp-land")
class AdaptiveGameScreenTest {
    @get:Rule val rule = createComposeRule()

    private fun show(width: Int, height: Int, font: Float = 1f, onSettings: () -> Unit = {}, score: Int = 123, gameOver: Boolean = false,
        onNewGame: () -> Unit = {}, onResult: () -> Unit = {}) {
        rule.setContent {
            val density = LocalDensity.current
            CompositionLocalProvider(LocalDensity provides Density(density.density, font)) {
                MaterialTheme {
                    Box(Modifier.size(width.dp, height.dp).testTag("viewport")) {
                        ModernGameScreen(
                            paletteFor(AppTheme.MODERN), score, 987,
                            listOf(BallColor.RED, BallColor.GREEN, BallColor.BLUE), true, true,
                            BoardSnapshot(List(81) { null }, null, emptySet(), emptyMap()),
                            {}, {}, onNewGame, {}, onSettings, {}, {},
                            GameExtras(modeLabel = "Classic", hintsLeft = 3, goalsLabel = "Goals 0/3",
                                gameOver = gameOver, onShowResult = onResult)
                        )
                    }
                }
            }
        }
    }

    @Test fun landscapeKeepsTheBoardSquareAndNearlyFullHeight() {
        show(899, 423)
        val board = rule.onNodeWithTag("adaptive-game-board").getUnclippedBoundsInRoot()
        val viewport = rule.onNodeWithTag("viewport").getUnclippedBoundsInRoot()
        assertEquals((board.right - board.left).value, (board.bottom - board.top).value, 0.1f)
        assertEquals("Landscape board uses the safe height minus 4dp each side",
            (viewport.bottom - viewport.top).value - 8f, (board.bottom - board.top).value, .5f)
        assertTrue(board.left >= viewport.left && board.right <= viewport.right)
        assertTrue(board.top >= viewport.top && board.bottom <= viewport.bottom)
        rule.onNodeWithContentDescription("Goals 0/3").assertIsDisplayed()
    }

    @Test fun narrowPortraitUsesFullBoardWidthAndKeepsPrimaryActionsReachable() {
        show(320, 640)
        val board = rule.onNodeWithTag("adaptive-game-board").getUnclippedBoundsInRoot()
        assertEquals(312f, (board.right - board.left).value, .5f)
        val undo = rule.onNodeWithContentDescription("Undo move").assertIsDisplayed().getUnclippedBoundsInRoot()
        assertTrue((undo.bottom - undo.top) >= 48.dp)
        rule.onNodeWithContentDescription("Hint (3 left)").assertIsDisplayed()
    }

    @Test fun settingsOpensDirectlyFromTheVisibleDock() {
        var opened = false
        show(320, 640, onSettings = { opened = true })
        rule.onNodeWithContentDescription("Settings").assertIsDisplayed().performClick()
        rule.runOnIdle { assertTrue(opened) }
    }

    @Test fun largeTextInAShortWindowDoesNotPushTheBoardOutsideTheViewport() {
        show(360, 480, 2f)
        val board = rule.onNodeWithTag("adaptive-game-board").getUnclippedBoundsInRoot()
        val viewport = rule.onNodeWithTag("viewport").getUnclippedBoundsInRoot()
        assertTrue((board.right - board.left) > 0.dp && (board.bottom - board.top) > 0.dp)
        assertTrue(board.left >= viewport.left && board.right <= viewport.right)
        assertTrue(board.top >= viewport.top && board.bottom <= viewport.bottom)
        rule.onNodeWithContentDescription("Undo move").assertIsDisplayed()
    }
    @Test fun shortLandscapeKeepsPrimaryActionsReachableWhileTheRailScrolls() {
        show(899, 280, 3f)
        rule.onNodeWithText("Next").performScrollTo()
        rule.onNodeWithContentDescription("Undo move").performScrollTo().assertIsDisplayed()
        rule.onNodeWithContentDescription("Hint (3 left)").performScrollTo().assertIsDisplayed()
    }

    @Test fun landscapeShowsTheEntireScoreEvenForLongGames() {
        show(899, 423, score = 12345678)
        rule.onNode(hasText("12345678") and hasAnyAncestor(hasTestTag("adaptive-game-panel")), useUnmergedTree = true)
            .performSemanticsAction(SemanticsActions.GetTextLayoutResult) { get ->
                val layouts = mutableListOf<TextLayoutResult>()
                assertTrue(get(layouts))
                assertFalse("Score must not overflow: " + layouts.joinToString { "size=${it.size}, width=${it.didOverflowWidth}, height=${it.didOverflowHeight}, lines=${it.lineCount}, input=${it.layoutInput}" }, layouts.any { it.hasVisualOverflow })
            }
    }

    @Test fun portraitShowsEveryBasicActionWithoutOpeningAMenu() {
        show(320, 640)
        listOf("New game", "Undo move", "Hint (3 left)", "Settings", "Statistics", "Mute sound", "Rules and info")
            .forEach { label ->
                val bounds = rule.onNodeWithContentDescription(label).assertIsDisplayed().getUnclippedBoundsInRoot()
                assertTrue("$label must have a 48dp target", bounds.bottom - bounds.top >= 48.dp)
            }
    }

    @Test @Config(sdk = [29]) fun landscapeAtEverydayLargeFontShowsEveryWholeAction() {
        show(899, 423, 1.3f)
        val viewport = rule.onNodeWithTag("viewport").getUnclippedBoundsInRoot()
        listOf("New game", "Undo move", "Hint (3 left)", "Settings", "Statistics", "Mute sound", "Rules and info")
            .forEach { label ->
                val bounds = rule.onNodeWithContentDescription(label).getUnclippedBoundsInRoot()
                assertTrue("$label must fit entirely without scrolling: $bounds / $viewport",
                    bounds.top >= viewport.top && bounds.bottom <= viewport.bottom)
            }
    }

    @Test fun gameOverKeepsNewGameResultAndSettingsDirectlyAccessible() {
        var newGames = 0
        var results = 0
        show(320, 640, gameOver = true, onNewGame = { newGames++ }, onResult = { results++ })
        rule.onNodeWithContentDescription("New game").assertIsDisplayed().performClick()
        rule.onNodeWithContentDescription("Result").assertIsDisplayed().performClick()
        rule.onNodeWithContentDescription("Settings").assertIsDisplayed()
        rule.onNodeWithContentDescription("Undo move").assertIsDisplayed()
        rule.runOnIdle {
            assertEquals(1, newGames)
            assertEquals(1, results)
        }
    }

    @Test fun extremeTextKeepsSecondaryActionsReachableInTheRail() {
        show(899, 280, 3f)
        rule.onNodeWithContentDescription("Settings").performScrollTo().assertIsDisplayed()
        rule.onNodeWithContentDescription("Rules and info").performScrollTo().assertIsDisplayed()
    }

    @Test fun portraitCompactDeckMatchesWebOrderWithSingleUtilityRow() {
        show(360, 740)
        val undo = rule.onNodeWithContentDescription("Undo move").assertIsDisplayed().getUnclippedBoundsInRoot()
        val hint = rule.onNodeWithContentDescription("Hint (3 left)").assertIsDisplayed().getUnclippedBoundsInRoot()
        val newGame = rule.onNodeWithContentDescription("New game").assertIsDisplayed().getUnclippedBoundsInRoot()
        // Primary row order synced with Web Modern: Undo | Hint | New game (accent CTA on the right).
        assertEquals(undo.top.value, hint.top.value, 1f)
        assertEquals(undo.top.value, newGame.top.value, 1f)
        assertTrue("Hint must be right of Undo", hint.left > undo.left)
        assertTrue("New game must be right of Hint", newGame.left > hint.left)

        // All four utility actions sit in one compact row beneath the primary row, each >= 48dp tall.
        val utilities = listOf("Statistics", "Mute sound", "Settings", "Rules and info")
            .map { rule.onNodeWithContentDescription(it).assertIsDisplayed().getUnclippedBoundsInRoot() }
        utilities.forEach { bounds ->
            assertTrue("Utility row must sit below primary row", bounds.top >= undo.bottom)
            assertEquals("All 4 utility actions must share one row", utilities.first().top.value, bounds.top.value, 1f)
            assertTrue("Utility target must be >= 48dp", bounds.bottom - bounds.top >= 48.dp)
        }
    }

    @Test fun landscapeSidePanelBalancesPrimaryAndUtilityGridWithoutOrphans() {
        show(899, 423)
        val undo = rule.onNodeWithContentDescription("Undo move").assertIsDisplayed().getUnclippedBoundsInRoot()
        val hint = rule.onNodeWithContentDescription("Hint (3 left)").assertIsDisplayed().getUnclippedBoundsInRoot()
        val newGame = rule.onNodeWithContentDescription("New game").assertIsDisplayed().getUnclippedBoundsInRoot()
        assertEquals(undo.top.value, hint.top.value, 1f)
        assertEquals(undo.top.value, newGame.top.value, 1f)

        val stats = rule.onNodeWithContentDescription("Statistics").assertIsDisplayed().getUnclippedBoundsInRoot()
        val sound = rule.onNodeWithContentDescription("Mute sound").assertIsDisplayed().getUnclippedBoundsInRoot()
        val settings = rule.onNodeWithContentDescription("Settings").assertIsDisplayed().getUnclippedBoundsInRoot()
        val rules = rule.onNodeWithContentDescription("Rules and info").assertIsDisplayed().getUnclippedBoundsInRoot()
        assertEquals(stats.top.value, sound.top.value, 1f)
        assertEquals(settings.top.value, rules.top.value, 1f)
        assertTrue("Utility grid must have two rows", settings.top > stats.bottom)
    }

    @Test fun lines98PlusRendersInModernGameScreenWithAllActions() {
        rule.setContent {
            MaterialTheme {
                Box(Modifier.size(360.dp, 740.dp).testTag("viewport")) {
                    ModernGameScreen(
                        paletteFor(AppTheme.LINES_98_PLUS), 420, 1280,
                        listOf(BallColor.RED, BallColor.GREEN, BallColor.BLUE), true, true,
                        BoardSnapshot(List(81) { null }, null, emptySet(), emptyMap()),
                        {}, {}, {}, {}, {}, {}, {},
                        GameExtras(modeLabel = "Classic", hintsLeft = 3, goalsLabel = "Goals 1/3")
                    )
                }
            }
        }
        rule.onNodeWithTag("adaptive-game-board").assertIsDisplayed()
        listOf("Undo move", "Hint (3 left)", "New game", "Statistics", "Mute sound", "Settings", "Rules and info", "Goals 1/3")
            .forEach { rule.onNodeWithContentDescription(it).assertIsDisplayed() }
    }

}

