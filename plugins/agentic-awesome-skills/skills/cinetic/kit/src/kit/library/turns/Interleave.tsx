// Interleave (turn, join): hold the old scene as a mosaic for three frames, then show the new scene for four.
// Avoid alternating whole scenes. Use a straight cut for reduced motion.
// Catalogue: ../catalog/turn.ts; props and recipe: references/library-turns.md.
import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { PixelFilter, useUid } from '../_shared';
import { type Scenes, sp } from './_shared';

export type InterleaveState = 'from' | 'to' | 'alt';

/** Each pattern entry lasts one frame at speed 1. Keep the texture close to the source luminance. */
export const Interleave: React.FC<
  Scenes & {
    pattern?: InterleaveState[];
    /** The texture frame; default the old scene as a mosaic. */
    alt?: React.ReactNode;
    /** Mosaic cell of the default texture frame, px at a 1080 frame. */
    cell?: number;
  }
> = ({ from, to, at: start, speed = 1, pattern = ['alt', 'alt', 'alt', 'to', 'to', 'to', 'to'], alt, cell = 18 }) => {
  const frame = useCurrentFrame();
  const { width: W, height: H } = useVideoConfig();
  const uid = useUid('il');
  const hold = sp(1, speed);
  if (frame < start) return <AbsoluteFill>{from}</AbsoluteFill>;
  const i = Math.floor((frame - start) / hold);
  if (i >= pattern.length) return <AbsoluteFill>{to}</AbsoluteFill>;
  const s = pattern[i];
  if (s === 'from') return <AbsoluteFill>{from}</AbsoluteFill>;
  if (s === 'to') return <AbsoluteFill>{to}</AbsoluteFill>;
  if (alt) return <AbsoluteFill>{alt}</AbsoluteFill>;
  const step = Math.max(4, Math.round((cell * Math.min(W, H)) / 1080));
  const fid = `${uid}f${frame}`;
  return (
    <AbsoluteFill>
      <PixelFilter id={fid} step={step} />
      <AbsoluteFill style={{ filter: `url(#${fid})` }}>{from}</AbsoluteFill>
    </AbsoluteFill>
  );
};

export const interleaveEnd = (at: number, steps = 7, speed = 1) => at + steps * sp(1, speed);
