// AAS: the card supplies its own time origin.
import { interpolate } from "remotion";

interface Props {
  frame: number;
  from: number;
  to: number;
  durationInFrames: number;
}

/**
 * Counts from `from` to `to` over `durationInFrames` with easeOut.
 * Driven by the card-local frame, even when seeking backwards.
 */
export const AnimatedNumber: React.FC<Props> = ({ frame, from, to, durationInFrames }) => {
  const t = interpolate(frame, [0, durationInFrames], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  // Ease-out cubic — fast start, slow finish, matches the ramp on data dashboards.
  const eased = 1 - (1 - t) ** 3;
  const value = Math.round(from + (to - from) * eased);
  return <>{value.toLocaleString()}</>;
};
