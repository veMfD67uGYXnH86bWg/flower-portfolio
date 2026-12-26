export const TAU = Math.PI * 2
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
export const lerp = (a, b, t) => a + (b - a) * t

/* Random numbers that repeat for the same seed, so a garden can be grown again (mulberry32) */
export const rng = seed => () => {
    seed = seed + 0x6D2B79F5 | 0
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed)
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
    return ((t ^ t >>> 14) >>> 0) / 4294967296
}

/* Rotations as plain [x, y, z, w] arrays. A garden has thousands of petals, and arrays go straight into the GPU buffer. */
export const multiply = (a, b) => [
    a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
]
export const chain = (...rotations) => rotations.reduce(multiply)
export const turnX = a => [Math.sin(a / 2), 0, 0, Math.cos(a / 2)]
export const turnY = a => [0, Math.sin(a / 2), 0, Math.cos(a / 2)]
export const turnZ = a => [0, 0, Math.sin(a / 2), Math.cos(a / 2)]
export const normalize = q => { const l = Math.hypot(...q); return q.map(v => v / l) }
export const rotate = (q, v) => {
    const [x, y, z, w] = q
    const a = y * v[2] - z * v[1] + w * v[0], b = z * v[0] - x * v[2] + w * v[1], c = x * v[1] - y * v[0] + w * v[2]
    return [v[0] + 2 * (y * c - z * b), v[1] + 2 * (z * a - x * c), v[2] + 2 * (x * b - y * a)]
}
