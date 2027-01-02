// Read a small subset of TS initializers as data. Never load a film, its imports or its dependencies.
const forbidden = new Set(['constructor', 'prototype', '__proto__']);
const bad = () => { throw new Error('Expected a plain constant (no calls, interpolation, accessors or spreads)'); };
const number = (v) => Number.isFinite(v) ? v : bad();

export function readConstant(texts, name, catalogue = false) {
  const cache = new Map(), pending = new Set();
  let budget = 20000;
  const read = (key, depth) => {
    if (forbidden.has(key) || !/^[A-Za-z_]\w*$/.test(key) || key.length > 128 || pending.has(key) || depth > 32) bad();
    if (cache.has(key)) return cache.get(key);
    if (pending.size + cache.size > 64) bad();
    pending.add(key);
    const pattern = new RegExp(`^${catalogue ? 'export ' : '(?:export\\s+)?'}const\\s+${key}\\b\\s*(?::[^=\\n]+)?=\\s*`, 'm');
    const src = texts.find((s) => pattern.test(s));
    if (!src) throw new Error(`no plain const ${key} in the film's files`);
    const m = pattern.exec(src);
    let at = m.index + m[0].length;
    const take = (regex) => {
      regex.lastIndex = at;
      const match = regex.exec(src);
      if (!match) return '';
      at = regex.lastIndex;
      return match[0];
    };
    const ws = () => { while (take(/\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\//y)) {} };
    const eat = (ch) => { ws(); if (src[at] !== ch) return false; at++; return true; };
    const expect = (ch) => { if (!eat(ch)) bad(); };
    const ident = () => { ws(); const id = take(/[A-Za-z_]\w*/y); return id && !forbidden.has(id) ? id : bad(); };
    const atom = (d) => {
      if (d > 40 || --budget < 0) bad();
      if (eat('[')) {
        const a = [];
        while (!eat(']')) {
          a.push(sum(d + 1));
          if (!eat(',')) { expect(']'); break; }
        }
        return a;
      }
      if (eat('{')) {
        const obj = Object.create(null);
        while (!eat('}')) {
          const k = ident();
          if (Object.hasOwn(obj, k)) bad();
          expect(':');
          obj[k] = sum(d + 1);
          if (!eat(',')) { expect('}'); break; }
        }
        return obj;
      }
      if (eat('(')) { const v = sum(d + 1); expect(')'); return v; }
      if (eat('-')) return -number(atom(d + 1));
      const n = take(/(?:0|[1-9]\d*)(?:\.\d+)?/y);
      if (n) return number(Number(n));
      if (catalogue) {
        const s = take(/'(?:[^'\\\r\n]|\\['\\])*'|"(?:[^"\\\r\n]|\\["\\])*"/y);
        return s ? s.slice(1, -1).replace(/\\(.)/g, '$1') : bad();
      }
      let v = read(ident(), d + 1);
      while (eat('.')) {
        const k = ident();
        if (!v || typeof v !== 'object' || !Object.hasOwn(v, k)) bad();
        v = v[k];
      }
      // Only reuse scalars. Repeated references must not expand arrays exponentially.
      return number(v);
    };
    const product = (d) => {
      let v = atom(d);
      while (eat('*') || eat('/')) {
        const op = src[at - 1], b = number(atom(d));
        v = number(op === '*' ? number(v) * b : number(v) / b);
      }
      return v;
    };
    const sum = (d) => {
      let v = product(d);
      while (eat('+') || eat('-')) {
        const op = src[at - 1], b = number(product(d));
        v = number(op === '+' ? number(v) + b : number(v) - b);
      }
      return v;
    };
    const value = sum(depth);
    ws();
    take(/as\s+const\b/y);
    ws();
    take(/satisfies\s+[A-Za-z_][\w<>[\], ]*/y);
    if (!eat(';') && at !== src.length) bad();
    pending.delete(key);
    cache.set(key, value);
    return value;
  };
  return read(name, 0);
}
