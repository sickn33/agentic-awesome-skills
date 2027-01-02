import type React from 'react';
import { useTextWidth } from '../../kit/type';

// Allow time for font measurement on a sheet with many WebGL views.
export const useTextWidthSlow = (text: string, style: React.CSSProperties, timeout = 240000) =>
  useTextWidth(text, style, timeout);
