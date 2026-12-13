"""Local motion for fitted 1080 x 1920 BGR stills. All times use a 30 fps clock."""

import math

import cv2
import numpy as np

W, H, FPS = 1080, 1920, 30
DIRECTED = ('waves', 'spray', 'lava')


def _soft(mask, sigma):
    return cv2.GaussianBlur(mask.astype(np.float32, copy=False), (0, 0), sigma)


def _boxes(boxes, feather=.03):
    mask = np.zeros((H, W), np.float32)
    for left, top, right, bottom in boxes:
        mask[int(top * H):int(bottom * H), int(left * W):int(right * W)] = 1
    return _soft(mask, feather * W)


def _masks(image, spec):
    """Select only named regions. Keep masks in original image coordinates."""
    h, s, v = cv2.split(cv2.cvtColor(image, cv2.COLOR_BGR2HSV))
    masks = {}
    if spec.get('smoke'):
        grey = _soft((s < 80) & (v > 35) & (v < 215), 8)
        masks['smoke'] = grey * _boxes(spec['smoke'])
    if spec.get('clouds'):
        masks['clouds'] = .8 * _boxes(spec['clouds'])
    if spec.get('water') or spec.get('churn'):
        # The fast current also sits over a faint water shimmer.
        boxes = spec.get('water', []) + spec.get('churn', [])
        masks['water'] = _boxes(boxes, .02) * (v > 35)
    if spec.get('waves'):
        masks['waves'] = [_boxes([r['box']]) for r in spec['waves']]
    if spec.get('churn'):
        masks['churn'] = _boxes(spec['churn'], .01)
    if spec.get('steam') or spec.get('spray'):
        white = _soft((s < 70) & (v > 135), 5)
        if spec.get('steam'):
            masks['steam'] = white * _boxes(spec['steam'])
        if spec.get('spray'):
            masks['spray'] = [white * _boxes([r['box']], .02) for r in spec['spray']]
    if spec.get('lava') or spec.get('glow'):
        hot = ((h >= 6) & (h <= 32) & (s > 110) & (v > 150)).astype(np.uint8)
        if spec.get('lava'):
            core = _soft(cv2.dilate(hot, np.ones((21, 21), np.uint8)), 8)
            masks['lava'] = core * _boxes([r['box'] for r in spec['lava']])
        if spec.get('glow'):
            masks['glow'] = _soft(hot, 4) * _boxes(spec['glow'], .01)
    for mask in masks.values():
        for part in (mask if isinstance(mask, list) else (mask,)):
            np.clip(part, 0, 1, out=part)
    return masks


def _arrow(tile, box, flow):
    """A fixed-length arrow shows screen direction even on small boxes."""
    h, w = tile.shape[:2]
    dx, dy = flow
    scale = 23 / (math.hypot(dx, dy) or 1)
    x = min(w - 26, max(26, round(w * (box[0] + box[2]) / 2)))
    y = min(h - 26, max(26, round(h * (box[1] + box[3]) / 2)))
    a = (x - round(dx * scale), y - round(dy * scale))
    b = (x + round(dx * scale), y + round(dy * scale))
    for colour, weight in (((0, 0, 0), 6), ((30, 226, 255), 3)):
        cv2.arrowedLine(tile, a, b, colour, weight, cv2.LINE_AA, tipLength=.35)


def masks_preview(image, spec):
    """One labelled panel per effect. Cyan shows the mask, yellow shows flow."""
    masks = _masks(image, spec)
    width, height, header, gap = 324, 576, 48, 10
    cols = min(4, 1 + len(masks))
    rows = math.ceil((1 + len(masks)) / cols)
    grid = np.full((gap + rows * (height + header + gap),
                    gap + cols * (width + gap), 3), (22, 18, 15), np.uint8)
    source = cv2.resize(image, (width, height), interpolation=cv2.INTER_AREA)
    dim = source.astype(np.float32) * .34
    cyan = np.array([255, 235, 32], np.float32)
    for i, name in enumerate(['source', *masks]):
        y, x = divmod(i, cols)
        x, y = gap + x * (width + gap), gap + y * (height + header + gap)
        tile = grid[y + header:y + header + height, x:x + width]
        if i == 0:
            tile[:] = source
            label = 'Source / ' + spec.get('move', 'push')
            if spec.get('ash'):
                label += ' / ash'
        else:
            mask = masks[name]
            if isinstance(mask, list):
                merged = mask[0].copy()
                for part in mask[1:]:
                    np.maximum(merged, part, out=merged)
                mask = merged
            alpha = cv2.resize(mask, (width, height), interpolation=cv2.INTER_AREA)[..., None]
            tile[:] = np.clip(dim + (cyan - dim) * alpha, 0, 255).astype(np.uint8)
            label = name.capitalize() + ('' if mask.any() else ' / EMPTY')
            regions = spec.get(name, [])
            if name == 'water':
                regions = regions + spec.get('churn', [])
            for region in regions:
                box = region['box'] if name in DIRECTED else region
                a = (int(width * box[0]), int(height * box[1]))
                b = (min(width - 1, int(width * box[2])), min(height - 1, int(height * box[3])))
                cv2.rectangle(tile, a, b, (245, 245, 245), 1, cv2.LINE_AA)
                if name in DIRECTED:
                    _arrow(tile, box, region['flow'])
        cv2.putText(grid, label, (x + 5, y + 32), cv2.FONT_HERSHEY_SIMPLEX,
                    .72, (241, 245, 252), 2, cv2.LINE_AA)
    return grid


def camera_matrix(move, index, count):
    """Map original pixels to this clip frame, including the slight handheld motion."""
    if move == 'still':
        return np.eye(2, 3, dtype=np.float64)
    t = index / FPS
    p = index / max(1, count - 1)
    e = p * p * (3 - 2 * p)
    cx = cy = .5
    if move in ('push', 'pull'):
        z = 1.02 + .16 * (e if move == 'push' else 1 - e)
    else:
        z = 1.12
        shift = .055 * (1 - 2 * e)
        if move in ('drift-left', 'drift-right'):
            cx += shift if move == 'drift-left' else -shift
        elif move in ('drift-up', 'drift-down'):
            cy += shift if move == 'drift-up' else -shift
        else:
            raise ValueError(f'Unknown camera move {move!r}')
    z *= 1 + .004 * math.sin(t * 1.7)
    matrix = cv2.getRotationMatrix2D((W * cx, H * cy), .25 * math.sin(t * .9), z)
    matrix[0, 2] += W * (.5 - cx)
    matrix[1, 2] += H * (.5 - cy)
    return matrix


def _noise(rng, scale, needed):
    # Draw every coarse grid to keep seeded particle locations stable when a
    # different effect is switched off. Only expand grids we actually use.
    small = rng.standard_normal((H // scale + 3, W // scale + 3)).astype(np.float32)
    if needed:
        field = cv2.resize(small, (W + 3 * scale, H + 3 * scale), interpolation=cv2.INTER_CUBIC)
        field = _soft(field, scale * .35)[:H, :W]
        return field / (field.std() + 1e-6)


def _lava_direction(regions):
    def unit(region):
        x, y = region['flow']
        length = math.hypot(x, y) or 1
        return x / length, y / length

    if len(regions) == 1:
        return unit(regions[0])
    # Each stream follows its own slope. Feather the directions where they meet
    # and keep the original union mask for the light and ember sources.
    dx = np.zeros((H, W), np.float32)
    dy = np.zeros_like(dx)
    total = np.zeros_like(dx)
    for region in regions:
        x, y = unit(region)
        weight = _boxes([region['box']])
        dx += x * weight
        dy += y * weight
        total += weight
    np.maximum(total, 1e-8, out=total)
    return dx / total, dy / total


def _flow(image, gx, gy, fx, fy, t, period, amplitude, wobble):
    """Crossfade two offset cycles so each sample resets at zero weight."""
    layer = np.zeros_like(image)
    for offset in (0., .5):
        phase = (t / period + offset) % 1.
        weight = 1 - abs(2 * phase - 1)
        if weight:
            dx = fx * amplitude * phase + wobble[0]
            dy = fy * amplitude * phase + wobble[1]
            layer += weight * cv2.remap(image, gx - dx, gy - dy, cv2.INTER_LINEAR,
                                        borderMode=cv2.BORDER_REFLECT)
    return layer


def _blend(out, layer, mask):
    weight = mask[..., None]
    out *= 1 - weight
    out += layer * weight


def _particles(rng, lava, ash_enabled):
    """Prepare particle tracks once and return the compositor for a given time."""
    points = np.argwhere(lava > .6) if lava is not None else ()
    n = min(140, len(points) // 400)
    if n:
        embers = points[rng.integers(0, len(points), n)].astype(np.float32)
        speeds = rng.uniform(.6, 2.2, n).astype(np.float32)
        phases = rng.uniform(0, 1, n)
    if ash_enabled:
        ash = np.stack([rng.uniform(0, H, 70), rng.uniform(0, W, 70)], 1).astype(np.float32)
        fall = rng.uniform(.4, 1.3, 70).astype(np.float32)

    def composite(out, t):
        if n:
            light = np.zeros((H, W), np.float32)
            for i, (y0, x0) in enumerate(embers):
                life = (t * .45 + phases[i]) % 1
                y = y0 - life * 260 * speeds[i]
                x = x0 + 18 * math.sin(life * 6 + i)
                if 0 <= y < H and 0 <= x < W:
                    cv2.circle(light, (int(x), int(y)), 2 if i % 3 else 3,
                               float(1 - life), -1, cv2.LINE_AA)
            light = _soft(light, 1.6) * 2.2
            out += light[..., None] * np.array([40, 150, 255], np.float32) * .9
        if ash_enabled:
            veil = np.zeros((H, W), np.float32)
            for i, (y0, x0) in enumerate(ash):
                y = (y0 + t * 60 * fall[i]) % H
                x = (x0 + 25 * math.sin(t * .8 + i)) % W
                cv2.circle(veil, (int(x), int(y)), 2, 1., -1, cv2.LINE_AA)
            _blend(out, 95., .35 * _soft(veil, 1.))

    return composite


def frames(image, spec, count, seed):
    """Yield silent 1080 x 1920 BGR byte frames using one shot's validated settings."""
    move = spec.get('move', 'push')
    masks = _masks(image, spec)
    rng = np.random.default_rng(seed)
    source = image.astype(np.float32)
    if 'clouds' in masks:
        masks['smoke'] = np.clip(masks.get('smoke', 0.) + masks.pop('clouds'), 0, 1)
    if 'smoke' in masks:
        masks['smoke'] *= .85
    if 'steam' in masks:
        masks['steam'] *= .9
    if masks.keys() - {'glow'}:
        gx, gy = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32))
    n1 = _noise(rng, 90, masks.keys() & {'steam', 'waves', 'churn', 'lava'})
    n2 = _noise(rng, 40, masks.keys() & {'steam', 'waves', 'churn', 'lava', 'water'})
    n3 = _noise(rng, 160, 'lava' in masks)
    if 'lava' in masks:
        fx, fy = _lava_direction(spec['lava'])
        amplitude = .16 * (.6 + .4 * np.clip(n3, -1, 1))
    particles = _particles(rng, masks.get('lava'), spec.get('ash', False))
    for index in range(count):
        t = index / FPS
        out = source.copy()

        def slide(dx, dy, period, distance, wobble=(0, 0)):
            return _flow(source, gx, gy, dx, dy, t, period, distance, wobble)

        if 'smoke' in masks:
            _blend(out, slide(1., -.25, 4., 18), masks['smoke'])
        if 'water' in masks:
            water = cv2.remap(source, gx + 2.2 * np.sin(gy / 23. + t * 3.1 + n2),
                              gy + 1.2 * np.cos(gx / 31. + t * 2.3),
                              cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
            _blend(out, water, masks['water'])
            del water
        for mask, region in zip(masks.get('waves', []), spec.get('waves', [])):
            _blend(out, slide(*region['flow'], 1.4, 30, (n1 * 3, n2 * 3)), mask)
        if 'churn' in masks:
            wobble = (n2 * 4 * math.sin(t * 2), n1 * 4 * math.cos(t * 2))
            _blend(out, slide(1., .3, .9, 26, wobble), masks['churn'])
        if 'steam' in masks:
            _blend(out, slide(.15, -1., 2.2, 34, (n1 * 3, n2 * 2)), masks['steam'])
        for mask, region in zip(masks.get('spray', []), spec.get('spray', [])):
            _blend(out, slide(*region['flow'], .5, 26), mask)
        if 'lava' in masks:
            wobble = (n2 * 2.5 * math.sin(t * 1.3), n1 * 2.5 * math.cos(t * 1.1))
            lava = slide(fx, fy, 1.6, 22, wobble)
            lava *= (1 + amplitude * np.sin(t * 2.4 + n2 * 2))[..., None]
            _blend(out, lava, masks['lava'])
            del lava
        if 'glow' in masks:
            out *= (1 + .22 * math.sin(t * 5) * masks['glow'])[..., None]
        particles(out, t)
        np.clip(out, 0, 255, out=out)
        if move != 'still':
            out = cv2.warpAffine(out, camera_matrix(move, index, count), (W, H),
                                 flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
        yield out.astype(np.uint8)
