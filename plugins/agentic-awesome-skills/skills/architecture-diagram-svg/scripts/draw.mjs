#!/usr/bin/env node
// Draws an architecture diagram as one SVG file. Plain Node, nothing to install.
// node draw.mjs system.json [system.svg]
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const W = 1200;
const EDGE = 40;
const LABELS = 128; // room for the row names on the left
const TRACK = 17; // distance between two lines in the same gap
const ZONE = 42; // room for the numbers above and below the tracks
const PORT = 28; // distance between two lines on the same side of a box
const R = 11;
const KINDS = ['app', 'service', 'store', 'queue', 'person', 'outside'];

const NARROW = "iljtfrI.,:;'|!()[] ";
const WIDE = 'mwMW@%';
// No browser here to measure text, so this guesses a little too wide on purpose.
export const textWidth = (text, size, bold) =>
  [...text].reduce((sum, ch) => sum + (ch > '\u2e80' ? 1.05 : NARROW.includes(ch) ? 0.36 : WIDE.includes(ch) ? 0.95 : /[A-Z]/.test(ch) ? 0.73 : 0.6), 0) * size * (bold ? 1.04 : 0.97);

function wrap(text, size, width, bold) {
  const lines = [];
  for (const word of String(text ?? '').split(/\s+/).filter(Boolean)) {
    const longer = lines.length ? `${lines.at(-1)} ${word}` : word;
    if (lines.length && textWidth(longer, size, bold) <= width) lines[lines.length - 1] = longer;
    else lines.push(word);
  }
  return lines;
}

const esc = (s) => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function check(data) {
  const faults = [];
  const text = (value, name, max, optional) => {
    if (value == null && optional) return;
    if (typeof value !== 'string' || !value.trim()) faults.push(`${name} is missing.`);
    else if ([...value].length > max) faults.push(`${name} has ${[...value].length} characters, the limit is ${max}: "${value}"`);
  };
  text(data.title, 'title', 60);
  text(data.note, 'note', 160, true);
  if (data.color != null && !/^#[0-9a-f]{6}$/i.test(data.color)) faults.push('color looks like "#2f6fed".');
  const rows = Array.isArray(data.rows) ? data.rows : [];
  const steps = Array.isArray(data.steps) ? data.steps : [];
  if (rows.length < 2 || rows.length > 5) faults.push(`rows: 2 to 5, not ${rows.length}.`);
  if (steps.length < 1 || steps.length > 12) faults.push(`steps: 1 to 12, not ${steps.length}.`);
  const ids = new Set();
  rows.forEach((row, i) => {
    text(row.name, `the name of row ${i + 1}`, 24, true);
    const parts = Array.isArray(row.parts) ? row.parts : [];
    if (parts.length < 1 || parts.length > 4) faults.push(`Row ${i + 1}: 1 to 4 parts, not ${parts.length}.`);
    for (const part of parts) {
      text(part.id, 'the id of a part', 30);
      text(part.name, `the name of "${part.id}"`, 28);
      text(part.does, `"does" of "${part.id}"`, 60, true);
      if (part.kind != null && !KINDS.includes(part.kind)) faults.push(`kind is one of ${KINDS.join(', ')}, not "${part.kind}".`);
      if (ids.has(part.id)) faults.push(`Two parts have the id "${part.id}".`);
      ids.add(part.id);
    }
  });
  steps.forEach((step, i) => {
    for (const end of ['from', 'to']) if (!ids.has(step[end])) faults.push(`Step ${i + 1}: no part has the id "${step[end]}".`);
    if (step.from === step.to) faults.push(`Step ${i + 1} goes from a part to itself.`);
    text(step.text, `the text of step ${i + 1}`, 64);
  });
  return faults;
}

function permutations(list) {
  if (list.length < 2) return [list];
  return list.flatMap((x, i) => permutations(list.filter((_, k) => k !== i)).map((rest) => [x, ...rest]));
}

/** Pieces of lines: how often do they cross, and do any lie on top of each other? */
export function clashes(pieces) {
  let crossed = 0, covered = 0;
  for (let i = 0; i < pieces.length; i++)
    for (let k = i + 1; k < pieces.length; k++) {
      const a = pieces[i], b = pieces[k];
      if (a.step === b.step) continue;
      const flat = (p) => p.y1 === p.y2;
      if (flat(a) === flat(b)) {
        const [at, lo, hi] = flat(a) ? ['y1', 'x1', 'x2'] : ['x1', 'y1', 'y2'];
        if (Math.abs(a[at] - b[at]) < 6 && Math.min(Math.max(a[lo], a[hi]), Math.max(b[lo], b[hi])) - Math.max(Math.min(a[lo], a[hi]), Math.min(b[lo], b[hi])) > 1) covered++;
      } else {
        const [h, v] = flat(a) ? [a, b] : [b, a];
        if (v.x1 > Math.min(h.x1, h.x2) && v.x1 < Math.max(h.x1, h.x2) && h.y1 > Math.min(v.y1, v.y2) && h.y1 < Math.max(v.y1, v.y2)) crossed++;
      }
    }
  return { crossed, covered };
}

/** Positions for one order of the parts. Lines run in the gaps between the rows and right of all boxes, never through a box. */
export function layout(data, order) {
  const rows = order.length;
  const at = new Map();
  order.forEach((row, r) => row.forEach((part, c) => at.set(part.id, { part, r, c, sides: { top: [], bottom: [], left: [], right: [] } })));
  const lines = data.steps.map((step, i) => ({ step: i, late: Boolean(step.later), a: at.get(step.from), b: at.get(step.to), runs: [] }));
  let outer = 0;
  for (const line of lines) {
    const { a, b } = line, down = b.r - a.r;
    if (down === 0 && Math.abs(a.c - b.c) === 1) [line.s, line.t] = a.c < b.c ? ['right', 'left'] : ['left', 'right'];
    else if (down === 0) line.s = line.t = 'bottom';
    else [line.s, line.t] = down > 0 ? ['bottom', 'top'] : ['top', 'bottom'];
    line.far = Math.abs(down) > 1;
    if (line.far) outer++;
    line.p = { line, box: a, other: b };
    line.q = { line, box: b, other: a };
    a.sides[line.s].push(line.p);
    b.sides[line.t].push(line.q);
  }

  const right = W - EDGE - (outer ? outer * TRACK + 8 : 0), left = EDGE + LABELS;
  const most = Math.max(...order.map((row) => row.length));
  const spare = most > 1 ? 82 : 0;
  const bw = Math.min(232, (right - left - spare * (most - 1)) / most);
  for (const row of order) {
    const pitch = Math.min(bw + 130, row.length > 1 ? (right - left - bw) / (row.length - 1) : 0);
    const from = (left + right) / 2 - (pitch * (row.length - 1) + bw) / 2;
    row.forEach((part, c) => (at.get(part.id).x = from + c * pitch));
  }
  const faults = [];
  const heights = order.map((row) =>
    Math.max(...row.map((part) => {
      const box = at.get(part.id);
      box.name = wrap(part.name, 17, bw - 32, true);
      box.does = wrap(part.does, 13.5, bw - 32);
      for (const [text, size, bold] of [...box.name.map((t) => [t, 17, true]), ...box.does.map((t) => [t, 13.5, false])]) if (textWidth(text, size, bold) > bw - 24) faults.push(`"${text}" is too long for its box.`);
      for (const side of ['top', 'bottom']) if ((box.sides[side].length - 1) * PORT > bw - 36) faults.push(`Too many lines meet at "${part.name}". Split it or leave out a step.`);
      box.text = box.name.length * 21 + (box.does.length ? 5 + box.does.length * 18 : 0);
      return Math.max(box.text + 34, (Math.max(box.sides.left.length, box.sides.right.length) + 0.4) * PORT);
    }))
  );

  // Where the lines touch the boxes, sorted by where they are going.
  for (const box of at.values()) {
    box.w = bw;
    const mid = box.x + bw / 2;
    for (const side of ['top', 'bottom']) {
      const ends = box.sides[side];
      const goal = (e) => (e.line.far ? W : e.other.x + bw / 2);
      ends.sort((x, y) => goal(x) - goal(y) || x.line.step - y.line.step);
      const gap = Math.min(46, ends.length > 1 ? (bw - 36) / (ends.length - 1) : 0);
      ends.forEach((e, i) => (e.x = mid + (i - (ends.length - 1) / 2) * gap));
    }
  }
  // Two boxes above each other: one straight line where there is room for it.
  const fits = (end, side, x) => x > end.box.x + 16 && x < end.box.x + bw - 16 && end.box.sides[side].every((e) => e === end || Math.abs(e.x - x) >= PORT - 0.01);
  const ends = (gap) => lines.flatMap((l) => [[l.p, l.s], [l.q, l.t]]).filter(([e, side]) => (side === 'bottom' && e.box.r === gap) || (side === 'top' && e.box.r === gap + 1));
  const clear = (end, x, gap) => ends(gap).every(([e]) => e.line === end.line || Math.abs(e.x - x) >= 15);
  for (const line of lines) {
    if (line.far || line.a.r === line.b.r) continue;
    const gap = Math.min(line.a.r, line.b.r), { p, q } = line;
    const middle = (Math.max(line.a.x, line.b.x) + Math.min(line.a.x, line.b.x) + bw) / 2;
    const x = [p.x, q.x, middle].find((x) => fits(p, line.s, x) && fits(q, line.t, x) && clear(p, x, gap));
    if (x != null) p.x = q.x = x;
  }
  for (let gap = 0; gap < rows; gap++)
    for (const [end, side] of ends(gap)) {
      if (side !== 'top' || clear(end, end.x, gap)) continue;
      const x = [15, -15, 21, -21, 30, -30].map((d) => end.x + d).find((x) => fits(end, side, x) && clear(end, x, gap));
      if (x != null) end.x = x;
    }

  // Horizontal pieces, one track each.
  const lanes = lines.filter((l) => l.far).sort((x, y) => Math.abs(x.a.r - x.b.r) - Math.abs(y.a.r - y.b.r));
  lanes.forEach((line, i) => (line.lane = right + 12 + (i + 0.5) * TRACK));
  for (const line of lines) {
    if (line.s === 'left' || line.s === 'right') continue;
    const { a, b, p, q } = line, step = line.step;
    if (line.far) {
      const down = b.r > a.r;
      line.runs.push({ line, step, gap: down ? a.r : a.r - 1, x1: p.x, x2: line.lane, up1: down, up2: !down });
      line.runs.push({ line, step, gap: down ? b.r - 1 : b.r, x1: line.lane, x2: q.x, up1: down, up2: !down });
    } else if (a.r === b.r) line.runs.push({ line, step, gap: a.r, x1: p.x, x2: q.x, up1: true, up2: true });
    else if (Math.abs(p.x - q.x) > 0.5) line.runs.push({ line, step, gap: Math.min(a.r, b.r), x1: p.x, x2: q.x, up1: b.r > a.r, up2: b.r < a.r });
  }
  const gaps = Array.from({ length: rows }, (_, gap) => {
    const runs = lines.flatMap((l) => l.runs.filter((r) => r.gap === gap));
    const straight = lines.filter((l) => !l.far && !l.runs.length && l.s !== 'left' && l.s !== 'right' && Math.min(l.a.r, l.b.r) === gap);
    const cost = (list) => {
      const pieces = straight.map((l) => ({ step: l.step, x1: l.p.x, x2: l.p.x, y1: -9, y2: 99 }));
      list.forEach((r, i) => pieces.push(
        { step: r.step, x1: r.x1, x2: r.x2, y1: i * 7, y2: i * 7 },
        { step: r.step, x1: r.x1, x2: r.x1, y1: i * 7, y2: r.up1 ? -9 : 99 },
        { step: r.step, x1: r.x2, x2: r.x2, y1: i * 7, y2: r.up2 ? -9 : 99 }
      ));
      const c = clashes(pieces);
      return c.crossed + c.covered * 50;
    };
    let best = runs, score = cost(runs);
    if (runs.length <= 5) {
      for (const list of permutations(runs)) { const c = cost(list); if (c < score) [best, score] = [list, c]; }
    } else {
      for (let again = true; again; ) {
        again = false;
        for (let i = 0; i < best.length; i++)
          for (let k = i + 1; k < best.length; k++) {
            const list = [...best];
            [list[i], list[k]] = [list[k], list[i]];
            const c = cost(list);
            if (c < score) [best, score, again] = [list, c, true];
          }
      }
    }
    return best;
  });

  let y = 0;
  const bands = [];
  order.forEach((row, r) => {
    for (const part of row) Object.assign(at.get(part.id), { y, h: heights[r] });
    bands.push({ y, h: heights[r] });
    y += heights[r];
    if (r < rows - 1 || gaps[r].length) {
      gaps[r].forEach((run, i) => (run.y = y + ZONE + i * TRACK));
      y += (r < rows - 1 ? 2 * ZONE : ZONE + 8) + Math.max(0, gaps[r].length - 1) * TRACK;
    }
  });

  // Lines between neighbours in a row.
  for (const box of at.values()) {
    const mine = box.sides.right;
    const pair = lines.filter((l) => (l.s === 'right' && l.a === box) || (l.t === 'right' && l.b === box));
    if (mine.length) pair.forEach((l, i) => (l.p.y = l.q.y = box.y + box.h / 2 + (i - (pair.length - 1) / 2) * PORT));
  }
  for (const line of lines) {
    const { a, b, p, q } = line;
    if (line.s === 'left' || line.s === 'right') {
      line.points = [[line.s === 'right' ? a.x + bw : a.x, p.y], [line.t === 'right' ? b.x + bw : b.x, q.y]];
      line.badge = [line.points[0][0] + (line.s === 'right' ? 20 : -20), p.y];
      continue;
    }
    const y1 = line.s === 'bottom' ? a.y + a.h : a.y, y2 = line.t === 'bottom' ? b.y + b.h : b.y;
    line.points = [[p.x, y1]];
    for (const run of line.runs) line.points.push([run.x1, run.y], [run.x2, run.y]);
    line.points.push([q.x, y2]);
    line.badge = [p.x, y1 + (line.s === 'bottom' ? 21 : -21)];
  }
  const pieces = lines.flatMap((l) => l.points.slice(1).map(([x2, y2], i) => ({ step: l.step, x1: l.points[i][0], y1: l.points[i][1], x2, y2 })));
  return { boxes: [...at.values()], lines, bands, height: y, faults, pieces, right, ...clashes(pieces) };
}

/** Tries other orders within the rows and keeps one only if fewer lines cross. */
export function arrange(data) {
  let order = data.rows.map((row) => [...row.parts]);
  let best = layout(data, order);
  const cost = (l) => l.crossed + 50 * l.covered + 1000 * l.faults.length;
  for (let again = true, round = 0; again && round < 6 && cost(best); round++) {
    again = false;
    for (let r = 0; r < order.length; r++)
      for (let i = 0; i < order[r].length; i++)
        for (let k = i + 1; k < order[r].length; k++) {
          const next = order.map((row) => [...row]);
          [next[r][i], next[r][k]] = [next[r][k], next[r][i]];
          const tried = layout(data, next);
          if (cost(tried) < cost(best)) [best, order, again] = [tried, next, true];
        }
  }
  return best;
}

const round = (n) => Math.round(n * 10) / 10;
function rounded(points) {
  const pts = points.filter((p, i) => !i || Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]) > 0.5);
  let d = `M${pts[0].map(round).join(' ')}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]];
    const near = (to) => { const len = Math.hypot(to[0] - b[0], to[1] - b[1]), r = Math.min(7, len / 2); return [b[0] + ((to[0] - b[0]) * r) / len, b[1] + ((to[1] - b[1]) * r) / len]; };
    d += `L${near(a).map(round).join(' ')}Q${b.map(round).join(' ')} ${near(c).map(round).join(' ')}`;
  }
  return `${d}L${pts.at(-1).map(round).join(' ')}`;
}

export function draw(data) {
  const plan = arrange(data);
  const color = data.color ?? '#2f6fed';
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  const onColor = 0.299 * r + 0.587 * g + 0.114 * b > 150 ? '#16202e' : '#ffffff';
  const out = [];
  const say = (x, y, text, size, more = '') => out.push(`<text x="${round(x)}" y="${round(y)}" font-size="${size}" ${more}>${esc(text)}</text>`);
  let y = EDGE + 26;
  for (const line of wrap(data.title, 30, W - 2 * EDGE, true)) { say(EDGE, y, line, 30, 'font-weight="700"'); y += 36; }
  for (const line of wrap(data.note, 16, W - 2 * EDGE - 200)) { say(EDGE, y - 4, line, 16, 'fill="#526074"'); y += 23; }
  const top = y + 18;
  const body = [];
  plan.bands.forEach((band, i) => {
    body.push(`<rect x="${EDGE - 16}" y="${round(band.y - 14)}" width="${round(plan.right - EDGE + 28)}" height="${round(band.h + 28)}" rx="12" fill="#f2f5f9"/>`);
    const lines = wrap(data.rows[i].name, 14, LABELS - 18, true);
    lines.forEach((line, k) => body.push(`<text x="${EDGE}" y="${round(band.y + band.h / 2 + 5 + (k - (lines.length - 1) / 2) * 18)}" font-size="14" font-weight="700" fill="#526074">${esc(line)}</text>`));
  });
  for (const line of plan.lines) {
    const [x, y2] = line.points.at(-1), [px, py] = line.points.at(-2);
    const dx = Math.sign(round(x - px)), dy = Math.sign(round(y2 - py));
    const stop = [...line.points.slice(0, -1), [x - dx * 7, y2 - dy * 7]];
    body.push(`<path d="${rounded(stop)}" fill="none" stroke="#33435a" stroke-width="2"${line.late ? ' stroke-dasharray="6 5"' : ''}/>`);
    body.push(`<path d="M${round(x)} ${round(y2)}l${-dx * 11 - dy * 5.5} ${-dy * 11 - dx * 5.5}l${dy * 11} ${dx * 11}z" fill="#33435a"/>`);
  }
  for (const box of plan.boxes) {
    const { x, y: by, w, h, part } = box, outside = part.kind === 'outside';
    const look = `fill="#ffffff" stroke="${outside ? '#7b8aa0' : '#33435a'}" stroke-width="2"${outside ? ' stroke-dasharray="6 5"' : ''}`;
    if (part.kind === 'store') body.push(`<path d="M${round(x)} ${round(by + 9)}a${w / 2} 9 0 0 1 ${w} 0v${round(h - 18)}a${w / 2} 9 0 0 1 ${-w} 0z" ${look}/><path d="M${round(x)} ${round(by + 9)}a${w / 2} 9 0 0 0 ${w} 0" fill="none" stroke="#33435a" stroke-width="2"/>`);
    else body.push(`<rect x="${round(x)}" y="${round(by)}" width="${round(w)}" height="${round(h)}" rx="${part.kind === 'person' ? round(Math.min(h / 2, 34)) : 8}" ${look}/>`);
    if (part.kind === 'queue') body.push(`<path d="M${round(x + w - 10)} ${round(by + 8)}v${round(h - 16)}M${round(x + w - 16)} ${round(by + 8)}v${round(h - 16)}" stroke="#33435a" stroke-width="2"/>`);
    let ty = by + (h - box.text) / 2 + 16 + (part.kind === 'store' ? 5 : 0);
    for (const line of box.name) { body.push(`<text x="${round(x + w / 2)}" y="${round(ty)}" font-size="17" font-weight="700" text-anchor="middle">${esc(line)}</text>`); ty += 21; }
    ty += 3;
    for (const line of box.does) { body.push(`<text x="${round(x + w / 2)}" y="${round(ty)}" font-size="13.5" fill="#526074" text-anchor="middle">${esc(line)}</text>`); ty += 18; }
  }
  const dot = (x, dy, n) => `<circle cx="${round(x)}" cy="${round(dy)}" r="${R}" fill="${color}"/><text x="${round(x)}" y="${round(dy + 4.3)}" font-size="12" font-weight="700" fill="${onColor}" text-anchor="middle">${n}</text>`;
  for (const line of plan.lines) body.push(dot(...line.badge, line.step + 1));
  out.push(`<g transform="translate(0 ${round(top + 14)})">${body.join('\n')}</g>`);
  // The steps in words, in two columns.
  y = top + 14 + plan.height + 60;
  const half = Math.ceil(data.steps.length / 2), cw = (W - 2 * EDGE) / 2;
  let end = y;
  [data.steps.slice(0, half), data.steps.slice(half)].forEach((list, c) => {
    let sy = y;
    list.forEach((step, i) => {
      const x = EDGE + c * cw;
      out.push(dot(x + R, sy - 5, c * half + i + 1));
      for (const line of wrap(step.text, 16, cw - 60)) { say(x + 34, sy, line, 16); sy += 21; }
      sy += 11;
    });
    end = Math.max(end, sy);
  });
  const H = Math.ceil(end + 10);
  const desc = data.steps.map((s, i) => `${i + 1}. ${s.text}`).join(' ');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-labelledby="t d" font-family="ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" fill="#16202e">
<title id="t">${esc(data.title)}</title><desc id="d">${esc(desc)}</desc>
<rect width="${W}" height="${H}" rx="14" fill="#ffffff"/>
${out.join('\n')}
</svg>
`;
  return { svg, plan };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [input, output = input?.replace(/\.json$/i, '') + '.svg'] = process.argv.slice(2);
  const stop = (text) => { console.error(text); process.exit(1); };
  if (!input) stop('Use: node draw.mjs system.json [system.svg]');
  let data;
  try { data = JSON.parse(readFileSync(input, 'utf8')); } catch (e) { stop(`Cannot read ${input}: ${e.message}`); }
  const faults = check(data);
  if (faults.length) stop(faults.join('\n'));
  const { svg, plan } = draw(data);
  if (plan.faults.length) stop([...new Set(plan.faults)].join('\n'));
  writeFileSync(output, svg);
  console.log(`Saved ${resolve(output)}`);
  if (plan.covered) console.log('Two lines share a piece of their way. Move a part to another row or leave out a step.');
  else if (plan.crossed > 3) console.log(`${plan.crossed} places where lines cross. Moving a part next to its partner, or one step fewer, makes it easier to read.`);
}
