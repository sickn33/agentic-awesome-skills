// Orthographic view from (+x,+y,+z). Input dimensions share one unit.
export function project([x, y, z]) {
  return [(x - y) * Math.sqrt(0.75), (x + y) / 2 - z];
}

export function assembly(layers, gap = 0) {
  const valid = n => Number.isFinite(n) && n >= 0.01 && n <= 10000;
  if (!Array.isArray(layers) || !layers.length || layers.length > 100 ||
      (gap !== 0 && !valid(gap))) throw new RangeError('Invalid layers or gap');
  let base = 0;
  const points = [];
  const groups = [];
  for (const layer of layers) {
    if (!Array.isArray(layer) || layer.length !== 3 ||
        !Array.from(layer).every(valid)) throw new RangeError('Invalid dimensions');
    const [width, depth, height] = layer;
    const ring = z => [[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j]) =>
      project([i * width / 2, j * depth / 2, z]));
    const corners = [...ring(base), ...ring(base + height)];
    points.push(...corners);
    const face = (fill, ids) =>
      `<polygon fill="${fill}" points="${ids.map(i => corners[i].join(',')).join(' ')}"/>`;
    groups.push('<g>' + face('#bdced9', [1,2,6,5]) +
      face('#e2ebef', [2,3,7,6]) + face('#fafcfd', [4,5,6,7]) + '</g>');
    base += height + gap;
  }
  const span = axis => {
    const values = points.map(p => p[axis]);
    const start = Math.min(...values);
    return [start, Math.max(...values) - start];
  };
  const [x,w] = span(0);
  const [y,h] = span(1);
  const pen = Math.max(w,h) / 350;
  const pad = 8 * pen;
  const box = [x-pad, y-pad, w+2*pad, h+2*pad].join(' ');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" role="img" stroke="#203441" stroke-width="${pen}" stroke-linejoin="round">
<title>Isometric assembly with ${layers.length} layer(s)</title>
${groups.join('\n')}
</svg>`;
}
