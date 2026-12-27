import { BALL_COLORS } from './appearance';
import { contrastRatio, toRgb } from './colorlab';
import type { BallColor } from './engine/models';

/** Straight-line distance between two colours in RGB: crude, but enough to tell "alike" from "different". */
const distance = (a: string, b: string): number => {
  const x = toRgb(a);
  const y = toRgb(b);
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
};

/** What is wrong with a set of ball colours: pairs that look alike and colours lost against the cells. */
export function ballWarnings(balls: Record<BallColor, string>, cell: string): { similar: [BallColor, BallColor][]; faint: BallColor[] } {
  const similar: [BallColor, BallColor][] = [];
  for (let i = 0; i < BALL_COLORS.length; i++) {
    for (let j = i + 1; j < BALL_COLORS.length; j++) {
      if (distance(balls[BALL_COLORS[i]], balls[BALL_COLORS[j]]) < 70) similar.push([BALL_COLORS[i], BALL_COLORS[j]]);
    }
  }
  const faint = BALL_COLORS.filter((c) => contrastRatio(balls[c], cell) < 1.5);
  return { similar, faint };
}
