// PixelMark (logo, build): cells join in a seeded order and stay visible.
// First cells at 2 f, whole mark at 13 f. Row guides from 6 f and columns from 13 f.
// Caution: one flat ground and one cell colour; it is a mark made of cells, not a word (DotWord spells words).
// Catalogue: ../catalog/object.ts; props and recipe: references/library-objects.md.
import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { rnd } from './_shared';

/** The default mark: an arrow of cells rising to the right on a 5 x 5 grid. */
export const ARROW_CELLS: Array<[number, number]> = [
  [0, 4], [1, 3], [2, 2], [3, 1], [4, 0], [2, 0], [3, 0], [4, 1], [4, 2],
];

export const PixelMark: React.FC<{
  at?: number;
  /** The mark's cells, [column, row]. */
  cells?: Array<[number, number]>;
  color?: string;
  /** Hairline guide colour (false: none). */
  guides?: string | false;
  /** A cell's side in px (default 5.5 % of the short side). */
  cell?: number;
  /** Frame (from `at`) the mark steps down in size; none by default. */
  shrinkAt?: number;
  seed?: number;
  x?: number;
  y?: number;
}> = ({ at = 0, cells = ARROW_CELLS, color = '#FFFFFF', guides = 'rgba(255,255,255,0.16)', cell, shrinkAt, seed = 2, x, y }) => {
  const f = useCurrentFrame();
  const { width: W, height: H } = useVideoConfig();
  if (f < at) return null;
  const t = f - at;
  const c = cell ?? Math.min(W, H) * 0.055;
  if (!cells.length || cells.length > 4096 || cells.some((pair) => pair.some((value) => !Number.isInteger(value) || value < 0 || value > 1024)))
    throw new RangeError('Invalid PixelMark cells');
  const cols = Math.max(...cells.map((q) => q[0])) + 1;
  const rows = Math.max(...cells.map((q) => q[1])) + 1;
  const set = cells.map((_, i) => t >= 2 + Math.floor(rnd(seed, i, 2) * 12));
  let scale = 1;
  if (shrinkAt !== undefined && t >= shrinkAt) scale = [1, 0.82, 0.66, 0.54][Math.min(3, Math.floor((t - shrinkAt) / 2) + 1)];
  const s = c * scale;
  const cx = x ?? W / 2;
  const cy = y ?? H / 2;
  const left = cx - (cols * s) / 2;
  const top = cy - (rows * s) / 2;
  const lines: React.ReactNode[] = [];
  if (guides) {
    if (t >= 6)
      for (let r = 0; r <= rows; r++) {
        const a = rnd(seed, r, 4);
        const x0 = t >= 13 ? 0 : cx - W * (0.15 + a * 0.35);
        const x1 = t >= 13 ? W : cx + W * (0.1 + rnd(seed, r, 5) * 0.35);
        lines.push(<div key={`r${r}`} style={{ position: 'absolute', left: x0, width: x1 - x0, top: Math.round(top + r * s), height: 1, background: guides }} />);
      }
    if (t >= 13)
      for (let q = 0; q <= cols; q++) {
        lines.push(<div key={`c${q}`} style={{ position: 'absolute', top: 0, height: H, left: Math.round(left + q * s), width: 1, background: guides }} />);
      }
  }
  return (
    <AbsoluteFill>
      {lines}
      {cells.map((q, i) =>
        set[i] ? <div key={i} style={{ position: 'absolute', left: left + q[0] * s, top: top + q[1] * s, width: s + 0.5, height: s + 0.5, background: color }} /> : null,
      )}
    </AbsoluteFill>
  );
};
