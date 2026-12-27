/*! stage.js - a small, seekable timeline for video made from HTML. MIT licence.
 *
 * The one idea: the picture is a pure function of time. seek(t) must draw the
 * same frame whether you arrive from t-1/30, from the end, or from a cold load.
 * So there are no CSS transitions, no setTimeout and no requestAnimationFrame in
 * a scene: every moving thing is a tween, a seeded random or a function of t.
 */
(function () {
  'use strict';

  // ---------- easing ----------
  const pow = Math.pow, PI = Math.PI;
  const EASE = {
    linear: p => p,
    inQuad: p => p * p, outQuad: p => 1 - (1 - p) * (1 - p),
    inOutQuad: p => p < .5 ? 2 * p * p : 1 - pow(-2 * p + 2, 2) / 2,
    inCubic: p => p * p * p, outCubic: p => 1 - pow(1 - p, 3),
    inOutCubic: p => p < .5 ? 4 * p * p * p : 1 - pow(-2 * p + 2, 3) / 2,
    inQuart: p => pow(p, 4), outQuart: p => 1 - pow(1 - p, 4),
    inOutQuart: p => p < .5 ? 8 * pow(p, 4) : 1 - pow(-2 * p + 2, 4) / 2,
    inExpo: p => p <= 0 ? 0 : pow(2, 10 * p - 10),
    outExpo: p => p >= 1 ? 1 : 1 - pow(2, -10 * p),
    inOutExpo: p => p <= 0 ? 0 : p >= 1 ? 1 : p < .5 ? pow(2, 20 * p - 10) / 2 : (2 - pow(2, -20 * p + 10)) / 2,
    inOutSine: p => -(Math.cos(PI * p) - 1) / 2,
    outBack: p => 1 + 2.70158 * pow(p - 1, 3) + 1.70158 * pow(p - 1, 2),
    hold: p => p >= 1 ? 1 : 0,
  };
  // Damped spring, normalised so that it settles inside the tween's duration.
  // spring(0) never overshoots; spring(0.25) is lively; above 0.5 is a cartoon.
  function spring(bounce) {
    const z = 1 - Math.min(.9, Math.max(0, bounce === undefined ? .2 : bounce));
    const w = 7.5 / z;
    const raw = z >= 1 ? p => 1 - Math.exp(-w * p) * (1 + w * p)
      : p => { const d = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * p) * (Math.cos(d * p) + (z * w / d) * Math.sin(d * p)); };
    const end = raw(1);
    return p => p <= 0 ? 0 : p >= 1 ? 1 : raw(p) / end;
  }
  function easing(e) {
    if (typeof e === 'function') return e;
    if (!e) return EASE.outQuart;
    const m = /^spring(?:\(([\d.]+)\))?$/.exec(e);
    if (m) return spring(m[1] === undefined ? undefined : +m[1]);
    const s = /^steps\((\d+)\)$/.exec(e);
    if (s) return p => Math.floor(p * +s[1] + 1e-9) / +s[1];
    if (!EASE[e]) throw new Error('Unknown ease "' + e + '". Known: spring(b), steps(n), ' + Object.keys(EASE).join(', '));
    return EASE[e];
  }

  // ---------- helpers ----------
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, p) => a + (b - a) * p;
  const map = (v, a, b, c, d, e) => lerp(c, d, easing(e || 'linear')(clamp((v - a) / (b - a), 0, 1)));
  function random(seed) { // mulberry32: same seed, same sequence, on every machine
    let a = 0; const s = String(seed);
    for (let i = 0; i < s.length; i++) a = Math.imul(a ^ s.charCodeAt(i), 2654435761) >>> 0;
    return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  const NUM = /-?\d*\.?\d+(?:e-?\d+)?/g;
  // Every colour as rgba(r, g, b, a), with var() and rgb(from colour r g b / a) worked out, so that any two can blend.
  function hex(v, el) {
    v = String(v);
    for (let i = 0; i < 5 && v.includes('var('); i++) v = v.replace(/var\(\s*(--[\w-]+)\s*(?:,\s*([^()]*))?\)/g, (_, n, or) => getComputedStyle(el || document.documentElement).getPropertyValue(n).trim() || or || '');
    v = v.replace(/#([0-9a-f]{3,8})\b/gi, (_, h) => {
      if (h.length < 6) h = h.replace(/./g, '$&$&');
      const n = i => parseInt(h.slice(i, i + 2), 16);
      return 'rgba(' + n(0) + ', ' + n(2) + ', ' + n(4) + ', ' + (h.length === 8 ? n(6) / 255 : 1) + ')';
    });
    const alpha = a => a === undefined ? 1 : /%/.test(a) ? parseFloat(a) / 100 : +a;
    v = v.replace(/rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)/g, (_, r, g, b, a) => 'rgba(' + r + ', ' + g + ', ' + b + ', ' + alpha(a) + ')');
    return v.replace(/rgba?\(\s*from\s+rgba\(([^,]+), ([^,]+), ([^,]+), ([^)]+)\)\s+r\s+g\s+b\s*(?:\/\s*([\d.]+%?)\s*)?\)/g, (_, r, g, b, own, a) => 'rgba(' + r + ', ' + g + ', ' + b + ', ' + (a === undefined ? own : alpha(a)) + ')');
  }
  function mix(a, b, p, el) { // numbers, colours, or any strings with the same shape
    if (typeof a === 'number' && typeof b === 'number') return lerp(a, b, p);
    if (p <= 0) return a; if (p >= 1) return b;
    a = hex(a, el); b = hex(b, el);
    const x = a.match(NUM) || [], y = b.match(NUM) || [];
    if (x.length !== y.length) return p < .5 ? a : b;
    let i = 0;
    return b.replace(NUM, (_, at) => { // whole numbers for red, green and blue; everything else, alpha too, keeps its fraction
      const n = lerp(+x[i], +y[i], p), c = /rgba\(([^()]*)$/.exec(b.slice(0, at)); i++;
      return c && c[1].split(',').length < 4 ? Math.round(n) : +n.toFixed(4);
    });
  }

  const REST = { x: 0, y: 0, z: 0, scale: 1, scaleX: 1, scaleY: 1, rotate: 0, rotateX: 0, rotateY: 0, skewX: 0, skewY: 0, opacity: 1, blur: 0, draw: 1 };
  const MOVES = ['x', 'y', 'z', 'scale', 'scaleX', 'scaleY', 'rotate', 'rotateX', 'rotateY', 'skewX', 'skewY'];
  const unit = v => typeof v === 'number' ? v + 'px' : v;

  // ---------- video ----------
  function video(opts) {
    opts = Object.assign({ width: 1920, height: 1080, fps: 30 }, opts);
    const root = document.querySelector(opts.root || '#stage');
    if (!root) throw new Error('Add <div id="stage"> to the page.');
    Object.assign(root.style, { position: 'relative', width: opts.width + 'px', height: opts.height + 'px', overflow: 'hidden' });
    // A colour set in CSS counts; without either, the stage is black.
    if (opts.background) root.style.background = opts.background;
    else if (getComputedStyle(root).backgroundColor === 'rgba(0, 0, 0, 0)' && getComputedStyle(root).backgroundImage === 'none') root.style.background = '#000';
    const scenes = [], cues = [], tracks = new Map(), frames = [], lines = [], waits = [];
    let cursor = 0, now = 0, total = 0;

    const pick = (scope, target) => target instanceof Element ? [target]
      : typeof target === 'string' ? Array.from(scope.querySelectorAll(target)) : Array.from(target);

    function base(el, prop) {
      if (prop in REST) return REST[prop];
      const cs = getComputedStyle(el);
      return prop.startsWith('--') ? cs.getPropertyValue(prop).trim() : cs[prop];
    }
    function add(el, prop, tw) {
      if (!tracks.has(el)) tracks.set(el, new Map());
      const m = tracks.get(el);
      if (!m.has(prop)) m.set(prop, []);
      m.get(prop).push(tw);
    }

    // name: an element id. dur: seconds. overlap: seconds shared with the previous scene.
    function scene(name, o, build) {
      if (typeof o === 'number') o = { dur: o };
      const el = document.getElementById(name);
      if (!el) throw new Error('Scene "' + name + '" has no element with that id.');
      const overlap = o.overlap || 0;
      const start = o.start !== undefined ? o.start : Math.max(0, cursor - overlap);
      if (!(o.dur > 0)) throw new Error('Scene "' + name + '" needs a duration in seconds.');
      Object.assign(el.style, { position: 'absolute', inset: '0', overflow: 'hidden', zIndex: o.z !== undefined ? o.z : scenes.length + 1 });
      const s = { name, el, start, dur: o.dur, end: start + o.dur, intent: o.intent || '' };
      scenes.push(s); cursor = s.end; total = Math.max(total, s.end);

      const api = {
        el, start, dur: o.dur,
        $: q => el.querySelector(q), $$: q => Array.from(el.querySelectorAll(q)),
        // tween(target, {prop: [from, to]}, {at, dur, ease, stagger}); at is scene time
        tween(target, props, t) {
          t = Object.assign({ at: 0, dur: .6, ease: 'outQuart', stagger: 0 }, t);
          const els = pick(el, target);
          if (!els.length) throw new Error('Scene "' + name + '": nothing matches ' + target);
          const ease = easing(t.ease), n = els.length;
          els.forEach((e, i) => {
            const order = t.from === 'end' ? n - 1 - i : t.from === 'center' ? Math.abs(i - (n - 1) / 2) : i;
            const delay = typeof t.stagger === 'function' ? t.stagger(i, n) : t.stagger * order;
            for (const k in props) {
              const v = typeof props[k] === 'function' ? props[k](i, n, e) : props[k];
              const pair = Array.isArray(v) ? v : [null, v];
              add(e, k, { t0: start + t.at + delay, d: Math.max(t.dur, 1e-6), a: pair[0], b: pair[1], ease });
            }
          });
          return api;
        },
        from(target, props, t) { const p = {}; for (const k in props) { const v = props[k]; p[k] = typeof v === 'function' ? (i, n, e) => [v(i, n, e), k in REST ? REST[k] : base(e, k)] : [v, k in REST ? REST[k] : base(pick(el, target)[0], k)]; } return api.tween(target, p, t); },
        to(target, props, t) { return api.tween(target, props, t); },
        set(target, props, at) { return api.tween(target, props, { at: at || 0, dur: 1e-6, ease: 'linear' }); },
        // Counts with tabular figures, so digits do not jitter. It changes once per frame, so motion blur does not smear it.
        count(target, a, b, t) {
          t = Object.assign({ at: 0, dur: 1.2, ease: 'outExpo', format: n => Math.round(n).toLocaleString('en-US') }, t);
          const e = pick(el, target)[0], f = easing(t.ease); e.style.fontVariantNumeric = 'tabular-nums';
          return api.frame(lt => { const whole = Math.floor((lt + start) * opts.fps + 1e-6) / opts.fps - start; e.textContent = t.format(lerp(a, b, f(clamp((whole - t.at) / t.dur, 0, 1)))); });
        },
        type(target, t) { // typewriter; keeps the layout still by hiding, not removing
          t = Object.assign({ at: 0, cps: 24 }, t);
          const cs = split(pick(el, target)[0], 'chars');
          return api.frame(lt => cs.forEach((c, i) => { c.style.visibility = lt >= t.at + i / t.cps ? 'visible' : 'hidden'; }));
        },
        // rise('h1', .3, {by, y, blur, dur, stagger, out}): words arrive out of focus from just below,
        // and leave the same way, faster, at "out" (scene seconds).
        rise(target, at, t) {
          t = Object.assign({ by: 'words', y: 60, blur: 18, dur: .8, stagger: .07 }, t);
          const w = [].concat(...pick(el, target).map(e => split(e, t.by)));
          api.tween(w, { y: [t.y, 0], blur: [t.blur, 0], opacity: [0, 1] }, { at, dur: t.dur, ease: 'outExpo', stagger: t.stagger });
          return t.out ? api.tween(w, { y: -t.y * .65, blur: t.blur, opacity: 0 }, { at: t.out, dur: .28, ease: 'inCubic', stagger: Math.min(.02, t.stagger) }) : api;
        },
        // cursor('.cursor', [[time, x, y], ...], [clickTimes]): a pointer that travels on a slight arc
        // and squeezes when it clicks. Put the element at the top left; x, y is where its tip points.
        cursor(target, keys, clicks, tip) {
          const e = pick(el, target)[0]; tip = tip || [0, 0]; e.style.transformOrigin = tip[0] + 'px ' + tip[1] + 'px';
          return api.frame(lt => {
            let x = keys[0][1], y = keys[0][2];
            for (let i = 1; i < keys.length; i++) { const a = keys[i - 1], b = keys[i]; if (lt >= a[0]) { const p = map(lt, a[0], b[0], 0, 1, 'inOutCubic'); x = lerp(a[1], b[1], p); y = lerp(a[2], b[2], p) - Math.sin(p * Math.PI) * Math.abs(b[1] - a[1]) * .06; } }
            const k = (clicks || []).reduce((m, c) => m - .2 * Math.max(0, 1 - Math.abs(lt - c) / .11), 1);
            e.style.transform = 'translate(' + (x - tip[0]) + 'px,' + (y - tip[1]) + 'px) scale(' + k + ')';
          });
        },
        // Runs on every frame: fn(sceneSeconds, progress 0..1). Must not keep state.
        frame(fn) { frames.push({ s, fn }); return api; },
        // camera([{at, x, y, scale, rotate, ease}]) moves the scene's .cam element. If the scene
        // has [data-depth] layers it moves those instead: depth 1 is the subject, 0 is the sky,
        // above 1 is in front of the lens. "from" starts a move later than the previous key.
        camera(keys, target) {
          const layers = target ? pick(el, target) : pick(el, '[data-depth]').length ? pick(el, '[data-depth]') : pick(el, '.cam');
          if (!layers.length) throw new Error('Scene "' + name + '" needs a .cam element or [data-depth] layers.');
          layers.forEach(c => {
            const depth = c.dataset.depth === undefined ? 1 : +c.dataset.depth;
            const see = k => ({ x: k.x * depth, y: k.y * depth, scale: 1 + (k.scale - 1) * depth, rotate: k.rotate });
            let prev = Object.assign({ x: 0, y: 0, scale: 1, rotate: 0 }, keys[0]);
            const a = see(prev); for (const p in a) add(c, p, { t0: start + (prev.at || 0), d: 1e-6, a: a[p], b: a[p], ease: EASE.linear });
            keys.slice(1).forEach(k => {
              const next = Object.assign({}, prev, k), t0 = k.from !== undefined ? k.from : prev.at || 0, u = see(prev), w = see(next);
              for (const p in u) if (u[p] !== w[p]) add(c, p, { t0: start + t0, d: Math.max(1e-6, k.at - t0), a: u[p], b: w[p], ease: easing(k.ease || 'inOutCubic') });
              delete next.from; prev = next;
            });
          });
          return api;
        },
        // morph('#shape', ['M..', 'M..'], {at, dur}) turns one outline into another.
        // "turn" rotates the starting point (0..1) if the shape twists on the way.
        morph(target, ds, t) {
          t = Object.assign({ at: 0, dur: .8, ease: 'inOutQuart', points: 180, turn: 0 }, t);
          const e = pick(el, target)[0], ns = 'http://www.w3.org/2000/svg', probe = document.createElementNS(ns, 'path');
          const pts = ds.map((d, k) => { probe.setAttribute('d', d); const L = probe.getTotalLength(), q = []; for (let i = 0; i < t.points; i++) { const p = probe.getPointAtLength(((i / t.points + (k ? t.turn : 0)) % 1) * L); q.push([p.x, p.y]); } return q; });
          const f = easing(t.ease);
          return api.frame(lt => { const p = f(clamp((lt - t.at) / t.dur, 0, 1)); e.setAttribute('d', p <= 0 ? ds[0] : p >= 1 ? ds[1] : 'M' + pts[0].map((a, i) => lerp(a[0], pts[1][i][0], p).toFixed(2) + ' ' + lerp(a[1], pts[1][i][1], p).toFixed(2)).join('L') + 'Z'); });
        },
        // along('.dot', '#route', {at, dur, turn:true}) moves an element down an SVG path.
        // Put the element at the top left corner of the <svg>; the viewBox scale is applied for you.
        along(target, path, t) {
          t = Object.assign({ at: 0, dur: 1.2, ease: 'inOutCubic', turn: false, x: 0, y: 0 }, t);
          const e = pick(el, target)[0], p = pick(el, path)[0], L = p.getTotalLength(), f = easing(t.ease);
          return api.frame(lt => { const m = e.ownerSVGElement ? null : p.getCTM(), at = x => { const q = p.getPointAtLength(clamp(x, 0, L)); return m ? q.matrixTransform(m) : q; }, d = f(clamp((lt - t.at) / t.dur, 0, 1)) * L, a = at(d), b = at(d + 1), c = at(d - 1); e.style.transform = 'translate(' + (a.x + t.x) + 'px,' + (a.y + t.y) + 'px) translate(-50%,-50%)' + (t.turn ? ' rotate(' + Math.atan2(b.y - c.y, b.x - c.x) * 180 / PI + 'deg)' : ''); });
        },
        // footage('img.clip', 'name', {at, in, speed}) plays frames made by footage.mjs.
        // speed may be a function of scene time that returns source seconds, for a speed ramp.
        footage(target, name, t) {
          t = Object.assign({ at: 0, in: 0, speed: 1 }, t);
          const e = pick(el, target)[0], c = (window.FOOTAGE || {})[name];
          if (!c) throw new Error('No footage called "' + name + '". Run footage.mjs and load build/footage.js first.');
          return api.frame(lt => { const at = typeof t.speed === 'function' ? t.speed(lt) : t.in + (lt - t.at) * t.speed, n = clamp(Math.floor(at * c.fps + 1e-6), 0, c.frames - 1), src = c.dir + '/' + String(n + 1).padStart(5, '0') + '.jpg'; if (e.dataset.src !== src) { e.dataset.src = src; e.src = src; waits.push(e.decode().catch(() => { throw new Error('Missing footage frame ' + src); })); } });
        },
        sfx(kind, at, o2) { cues.push(Object.assign({ kind, t: +(start + at).toFixed(4), gain: 1 }, o2)); return api; },
      };

      const tr = o.in && o.in !== 'cut' ? (typeof o.in === 'string' ? { type: o.in } : o.in) : null;
      if (tr) enter(api, el, tr, overlap || .5, opts);
      if (build) build(api);
      return s;
    }

    function enter(api, el, tr, d, o) {
      const t = { at: 0, dur: tr.dur || d, ease: tr.ease || 'inOutQuart' }, W = o.width, H = o.height;
      const prev = scenes[scenes.length - 2];
      // Keep the scene before alive until it is covered, or the transition reveals an empty stage.
      if (prev && prev.end < api.start + t.dur && prev.end > api.start - .1) prev.end = api.start + t.dur;
      const kinds = {
        fade: () => api.tween(el, { opacity: [0, 1] }, Object.assign(t, { ease: 'inOutSine' })),
        push: () => { const v = { left: ['x', W], right: ['x', -W], up: ['y', H], down: ['y', -H] }[tr.dir || 'left']; api.tween(el, { [v[0]]: [v[1], 0] }, t); if (prev) add(prev.el, v[0], { t0: api.start, d: t.dur, a: 0, b: -v[1], ease: easing(t.ease) }); },
        cover: () => { const v = { left: ['x', W], right: ['x', -W], up: ['y', H], down: ['y', -H] }[tr.dir || 'up']; api.tween(el, { [v[0]]: [v[1], 0] }, t); },
        wipe: () => { const f = { left: 'inset(0% 0% 0% 100%)', right: 'inset(0% 100% 0% 0%)', up: 'inset(100% 0% 0% 0%)', down: 'inset(0% 0% 100% 0%)' }[tr.dir || 'left']; api.tween(el, { clipPath: [f, 'inset(0% 0% 0% 0%)'] }, t); },
        iris: () => { const at = (tr.x === undefined ? 50 : tr.x) + '% ' + (tr.y === undefined ? 50 : tr.y) + '%'; api.tween(el, { clipPath: ['circle(0% at ' + at + ')', 'circle(125% at ' + at + ')'] }, t); },
        zoom: () => { api.tween(el, { opacity: [0, 1] }, { at: t.dur * .35, dur: t.dur * .3, ease: 'linear' }); api.tween(el, { scale: [.72, 1] }, Object.assign({}, t, { ease: 'outQuart' })); if (prev) add(prev.el, 'scale', { t0: api.start, d: t.dur, a: 1, b: 2.4, ease: easing('inQuart') }); },
      };
      if (!kinds[tr.type]) throw new Error('Unknown transition "' + tr.type + '". Known: cut, ' + Object.keys(kinds).join(', '));
      kinds[tr.type]();
    }

    // captions([{text, start, end, words:[{w,start,end}]}]) in video seconds
    function captions(list, o) {
      o = Object.assign({ className: 'captions', max: 6 }, o);
      const box = document.createElement('div'); box.className = o.className; box.style.zIndex = 9000; root.appendChild(box);
      list.forEach(l => {
        const words = l.words && l.words.length ? l.words : even(l);
        for (let i = 0; i < words.length;) { // break after punctuation, or at max words
          let j = i; while (j < words.length - 1 && j - i + 1 < o.max && !/[.!?,;:]$/.test(words[j].w)) j++;
          if (words.length - 1 - j === 1) j++; // no one-word leftovers
          const w = words.slice(i, j + 1); lines.push({ start: w[0].start, end: w[w.length - 1].end, words: w, text: w.map(x => x.w).join(' ') }); i = j + 1;
        }
      });
      lines.sort((a, b) => a.start - b.start);
      lines.forEach((l, i) => { const n = lines[i + 1]; l.until = n && n.start - l.end < .6 ? n.start : l.end + .25; });
      let shown = -1;
      frames.push({ fn: t => {
        const i = lines.findIndex(l => t >= l.start - .04 && t < l.until);
        if (i !== shown) { shown = i; box.textContent = ''; if (i >= 0) { const p = document.createElement('p'); lines[i].words.forEach((w, k) => { if (k) p.append(' '); const s = document.createElement('span'); s.textContent = w.w; p.append(s); }); box.append(p); } }
        if (i >= 0) Array.from(box.querySelectorAll('span')).forEach((s, k) => { const w = lines[i].words, a = t >= w[k].start - .04; s.classList.toggle('on', a); s.classList.toggle('now', a && (k === w.length - 1 || t < w[k + 1].start - .04)); });
      } });
    }
    // Colour grade, like lift / gamma / gain wheels. Each is a number or [r, g, b], neutral 0 / 1 / 1.
    // grade({lift: [0, .01, .03], gamma: 1.05, gain: [1.04, 1, .96], saturation: .9}, element)
    let grades = 0;
    function grade(o, target) {
      const id = 'grade' + ++grades, tri = (x, d) => x === undefined ? [d, d, d] : Array.isArray(x) ? x : [x, x, x];
      const L = tri(o.lift, 0), G = tri(o.gamma, 1), K = tri(o.gain, 1), fn = i => 'type="table" tableValues="' + Array.from({ length: 33 }, (_, k) => clamp(L[i] + (K[i] - L[i]) * pow(k / 32, 1 / G[i]), 0, 1).toFixed(4)).join(' ') + '"';
      const box = document.createElement('div'); box.style.cssText = 'position:absolute;width:0;height:0';
      box.innerHTML = '<svg width="0" height="0"><filter id="' + id + '" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="' + (o.saturation === undefined ? 1 : o.saturation) + '"/><feComponentTransfer><feFuncR ' + fn(0) + '/><feFuncG ' + fn(1) + '/><feFuncB ' + fn(2) + '/></feComponentTransfer></filter></svg>';
      document.body.append(box);
      (target ? Array.from(root.querySelectorAll(target)) : [root]).forEach(e => { e.style.filter = 'url(#' + id + ')'; });
    }
    // Film grain that changes 12 times a second and is the same on every render.
    function grain(amount) {
      const c = document.createElement('canvas'), S = 256, tiles = []; c.width = c.height = S; const x = c.getContext('2d');
      for (let k = 0; k < 6; k++) { const r = random('grain' + k), im = x.createImageData(S, S); for (let i = 0; i < im.data.length; i += 4) { const n = 128 + (r() + r() + r() - 1.5) * 120; im.data[i] = im.data[i + 1] = im.data[i + 2] = n; im.data[i + 3] = 255; } x.putImageData(im, 0, 0); tiles.push('url(' + c.toDataURL() + ')'); }
      const d = document.createElement('div'); d.dataset.decor = ''; d.style.cssText = 'position:absolute;inset:0;z-index:8000;mix-blend-mode:overlay;opacity:' + (amount === undefined ? .18 : amount); root.append(d);
      frames.push({ fn: t => { const k = Math.floor(t * 12 + 1e-6); d.style.backgroundImage = tiles[k % 6]; d.style.backgroundPosition = (k * 97 % S) + 'px ' + (k * 57 % S) + 'px'; } });
    }
    function even(l) { const ws = l.text.split(/\s+/), n = ws.join('').length; let c = 0; return ws.map(w => { const a = c / n; c += w.length; return { w, start: lerp(l.start, l.end, a), end: lerp(l.start, l.end, c / n) }; }); }

    function value(list, el, prop, t) {
      // Latest tween that has begun wins; before the first one, show its start.
      let cur = null;
      for (const tw of list) if (t >= tw.t0 - 1e-9 && (!cur || tw.t0 >= cur.t0)) cur = tw;
      if (!cur) { const first = list.reduce((a, b) => b.t0 < a.t0 ? b : a); return first.a !== null ? first.a : base0(el, prop); }
      const from = cur.a !== null ? cur.a : prior(list, cur, el, prop);
      return mix(from, cur.b, cur.ease(clamp((t - cur.t0) / cur.d, 0, 1)), el);
    }
    function prior(list, tw, el, prop) { let p = null; for (const o of list) if (o !== tw && o.t0 < tw.t0 && (!p || o.t0 > p.t0)) p = o; return p ? p.b : base0(el, prop); }
    const memo = new Map();
    function base0(el, prop) { if (!memo.has(el)) memo.set(el, {}); const m = memo.get(el); if (!(prop in m)) m[prop] = base(el, prop); return m[prop]; }

    function seek(t) {
      now = t = clamp(t, 0, Math.max(0, total - 1e-6));
      for (const s of scenes) { s.on = t >= s.start - 1e-9 && t < s.end - 1e-9; s.el.style.display = s.on ? '' : 'none'; }
      for (const [el, m] of tracks) {
        const v = {}; for (const [prop, list] of m) v[prop] = value(list, el, prop, t);
        if (MOVES.some(k => k in v)) {
          const g = k => k in v ? v[k] : REST[k];
          let tf = 'translate3d(' + unit(g('x')) + ',' + unit(g('y')) + ',' + unit(g('z')) + ')';
          if (g('rotate')) tf += ' rotate(' + g('rotate') + 'deg)';
          if (g('rotateX')) tf += ' rotateX(' + g('rotateX') + 'deg)';
          if (g('rotateY')) tf += ' rotateY(' + g('rotateY') + 'deg)';
          if (g('skewX') || g('skewY')) tf += ' skew(' + g('skewX') + 'deg,' + g('skewY') + 'deg)';
          tf += ' scale(' + g('scale') * g('scaleX') + ',' + g('scale') * g('scaleY') + ')';
          el.style.transform = tf;
        }
        if ('blur' in v) el.style.filter = v.blur > .05 ? 'blur(' + v.blur + 'px)' : 'none';
        if ('draw' in v) { const L = el.getTotalLength ? el.getTotalLength() : 0; el.style.strokeDasharray = L + ' ' + L; el.style.strokeDashoffset = L * (1 - v.draw); }
        for (const k in v) if (MOVES.indexOf(k) < 0 && k !== 'blur' && k !== 'draw') k.startsWith('--') ? el.style.setProperty(k, v[k]) : el.style[k] = v[k];
      }
      for (const f of frames) if (!f.s || f.s.on) f.s ? f.fn(t - f.s.start, clamp((t - f.s.start) / f.s.dur, 0, 1)) : f.fn(t);
      return waits.length ? Promise.all(waits.splice(0)).then(() => t) : t; // the renderer waits for footage
    }

    const v = {
      width: opts.width, height: opts.height, fps: opts.fps, scenes, cues, lines, scene, captions, grade, grain, seek,
      get duration() { return total; }, get time() { return now; },
      // frame(fn): fn(filmSeconds) on every frame, for things that outlive one scene.
      frame: fn => { frames.push({ fn }); },
      sfx: (kind, t, o) => { cues.push(Object.assign({ kind, t, gain: 1 }, o)); },
      // Call last. The renderer waits for this promise.
      ready() {
        window.__video = v;
        v.loaded = document.fonts.ready
          .then(() => Promise.all(Array.from(document.fonts).map(f => f.load().catch(() => { throw new Error('Font failed to load: ' + f.family); }))))
          .then(() => Promise.all(Array.from(document.images).filter(i => i.getAttribute('src')).map(i => i.decode().catch(() => { throw new Error('Image failed to load: ' + i.src); }))))
          .then(() => { seek(0); if (!/[?&]render/.test(location.search)) player(v, root); return true; });
        v.loaded.catch(e => console.error(e.message));
        return v;
      },
    };
    return v;
  }

  // Wraps each word or character in a span. Words never break across lines.
  function split(el, by) {
    if (typeof el === 'string') el = document.querySelector(el);
    const out = [];
    el.setAttribute('aria-label', el.textContent);
    (function walk(node) {
      Array.from(node.childNodes).forEach(n => {
        if (n.nodeType === 1) return walk(n);
        if (n.nodeType !== 3) return;
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(part => {
          if (!part) return; if (/^\s+$/.test(part)) return frag.append(' ');
          const w = document.createElement('span'); w.className = 'word'; w.style.cssText = 'display:inline-block;white-space:nowrap';
          if (by === 'chars') { const g = window.Intl && Intl.Segmenter ? Array.from(new Intl.Segmenter().segment(part), x => x.segment) : Array.from(part); g.forEach(c => { const s = document.createElement('span'); s.className = 'char'; s.style.display = 'inline-block'; s.textContent = c; w.append(s); out.push(s); }); }
          else { w.textContent = part; out.push(w); }
          frag.append(w);
        });
        n.replaceWith(frag);
      });
    })(el);
    return out;
  }

  // Preview controls: space plays, arrows step one frame, drag to scrub.
  function player(v, root) {
    document.body.style.cssText += ';margin:0;background:#161616;overflow:hidden';
    const bar = document.createElement('div');
    bar.style.cssText = 'position:fixed;left:0;right:0;bottom:0;height:48px;display:flex;gap:14px;align-items:center;padding:0 16px;background:#000;color:#fff;font:13px ui-monospace,monospace;z-index:99999';
    bar.innerHTML = '<button style="font:inherit;padding:4px 12px">Play</button><input type="range" min="0" step="0.001" style="flex:1"><span></span>';
    document.body.append(bar);
    const [btn, range, label] = bar.children; range.max = v.duration;
    const fit = () => { const k = Math.min(innerWidth / v.width, (innerHeight - 48) / v.height); root.style.transformOrigin = '0 0'; root.style.transform = 'scale(' + k + ')'; };
    addEventListener('resize', fit); fit();
    const audio = new Audio('build/mix.wav'); let playing = false, t0 = 0;
    const show = t => { v.seek(t); range.value = t; const s = v.scenes.filter(x => x.on).pop(); label.textContent = t.toFixed(2) + ' / ' + v.duration.toFixed(2) + 's  ' + (s ? s.name : ''); };
    const stop = () => { playing = false; btn.textContent = 'Play'; audio.pause(); };
    const loop = () => { if (!playing) return; const t = (performance.now() - t0) / 1000; if (t >= v.duration) return stop(); show(t); requestAnimationFrame(loop); };
    const play = () => { if (playing) return stop(); const from = v.time >= v.duration - .05 ? 0 : v.time; playing = true; btn.textContent = 'Pause'; t0 = performance.now() - from * 1000; audio.currentTime = from; audio.play().catch(() => {}); loop(); };
    btn.onclick = play; range.oninput = () => { stop(); show(+range.value); };
    addEventListener('keydown', e => { if (e.code === 'Space') { e.preventDefault(); play(); } const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { stop(); show(clamp(v.time + d * (e.shiftKey ? 1 : 1 / v.fps), 0, v.duration)); } });
    const q = /[?&]t=([\d.]+)/.exec(location.search); show(q ? +q[1] : 0);
  }

  window.Stage = { video, split, random, spring, ease: easing, clamp, lerp, map, mix };
})();
