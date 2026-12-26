import { TAU, lerp, rng, chain, turnX, turnY, turnZ } from '../../utils/math.js'
import { FLOWERS } from './flowers.js'
import { rampIndex } from './palette.js'
import { tweaks } from './settings.js'
import { CLOCK } from '../../shaders/Sway.js'

const { sin, cos, min, max, hypot, floor, round, abs, atan2 } = Math

export const PETAL_STRIDE = 20   // numbers per petal, see addPetal
export const STEM_STRIDE = 10    // numbers per stem corner, see addRibbon

/* Turns the planting plan into plain lists of numbers for the GPU.
   A point p is { x, y, z, birth, flex, layer }: birth is when it grows in, flex how much it sways. */
export default class Planter {
    constructor({ width, height, scale, cell, keepClear }) {
        Object.assign(this, { width, height, scale, cell, keepClear })
        this.fullScale = scale
        this.petals = []
        this.stems = []
        this.blooms = []    // where flowers and leaves are, so the cursor can find them
        this.leaves = []
        this.addPetal = this.addPetal.bind(this)
    }

    /* Would something of this radius cover the words? */
    blocked(x, y, radius) {
        if (this.overWords) return false
        return this.keepClear.some(b => x > b[0] - radius && x < b[2] + radius && y > b[1] - radius && y < b[3] + radius)
    }

    addPetal(p, turn, o) {
        const { length, width, curl, cup, ruffle, leafLength, leafWidth, leafCurl } = tweaks.petals
        const leaf = o.kind === 2 || o.kind === 3, dome = o.kind === 4   // see PetalMaterial for the kinds
        const long = dome ? 1 : leaf ? leafLength : length, wide = dome ? 1 : leaf ? leafWidth : width
        this.petals.push(
            p.x, p.y, p.z, p.birth,
            ...turn,
            o.L * long, o.W * wide, o.kind || 0, rampIndex(o.ramp, p.layer),
            o.r0 || 0, (o.curl || 0) * (leaf ? leafCurl : curl), (o.cup || 0) * (leaf ? 1 : cup), (o.ruffle || 0) * ruffle,
            o.tone || 0, 1, p.flex, o.seed || 0,      // the 1 is "attached": falling petals set it to 0
        )
        return this.petals.length / PETAL_STRIDE - 1
    }

    /* A flat strip through some points, for stems */
    addRibbon(points, layer, ramp) {
        const id = rampIndex(ramp, layer)
        let previous = null
        points.forEach((p, i) => {
            const a = points[max(0, i - 1)], b = points[min(points.length - 1, i + 1)], l = hypot(b.x - a.x, b.y - a.y) || 1
            let nx = -(b.y - a.y) / l, ny = (b.x - a.x) / l
            if (nx + ny < 0) { nx = -nx; ny = -ny }                    // the + side is always the shaded one
            const corner = side => [p.x, p.y, p.z, max(p.r, this.cell * .62), nx, ny, side, p.birth, p.flex, id]
            const current = [corner(-1), corner(1)]
            if (previous) this.stems.push(...previous[0], ...previous[1], ...current[0], ...current[0], ...previous[1], ...current[1])
            previous = current
        })
    }

    addBloom(type, p, R, ramp, r, face) {
        if (p.layer < 2 && this.blocked(p.x, p.y, R * .9)) return
        const [yaw, pitch] = face || [(r() - .5) * 1.1, (r() - .5) * .9]
        const facing = chain(turnY(yaw), turnX(pitch), turnZ(r() * TAU))
        const ids = FLOWERS[type](this.addPetal, p, facing, R, ramp, r)
        this.blooms.push({ x: p.x, y: p.y, z: p.z, R, birth: p.birth, flex: p.flex, ids, lost: 0, layer: p.layer })
    }

    addLeaf(p, dx, dy, L, ramp, r, kind = 2) {
        const l = hypot(dx, dy) || 1; dx /= l; dy /= l
        const x = p.x + dx * L * .5, y = p.y + dy * L * .5
        if (p.layer < 2 && this.blocked(x, y, L * .55)) return
        const along = turnZ(atan2(-dx, dy))                            // points the leaf along (dx, dy)
        const id = this.addPetal(p, chain(along, turnY((r() - .5) * 1.1), turnX((r() - .35) * .8)),
            { kind, L, W: L * (kind === 3 ? .42 : .3) * (.9 + r() * .25), r0: L * .08, curl: (r() - .6) * 1.1, cup: .35 + r() * .35, ramp, tone: (r() - .5) * .16, seed: r() })
        if (p.layer < 2) this.leaves.push({ x, y, z: p.z, R: L * .5, birth: p.birth, ids: [id], lost: 0, flex: p.flex, layer: p.layer, leaf: true })
    }

    addTendril(p, angle, size, turn) {
        const points = []
        let { x, y } = p, step = size * .085
        for (let i = 0; i < 46; i++) {
            points.push({ x, y, z: p.z, r: 1, birth: p.birth + i * .012, flex: p.flex })
            x += cos(angle) * step; y += sin(angle) * step
            angle += turn * (.03 + i * tweaks.vines.tendrilCurl); step *= .972
        }
        if (p.layer < 2 && points.some(q => this.blocked(q.x, q.y, 4))) return
        this.addRibbon(points, p.layer, 'stem')
    }

    /* Hanging wisteria */
    addRaceme(p, length, ramp, r) {
        const S = this.scale, { x, y, z, birth, flex, layer } = p
        const count = round(length / (4.3 * S)), lean = (r() - .5) * .3, points = [], ids = []
        if (layer < 2 && (this.blocked(x, y + length * .5, 34 * S) || this.blocked(x, y + length, 20 * S) || this.blocked(x, y + 20 * S, 30 * S))) return
        for (let i = 0; i <= count; i++) {
            const t = i / count, py = y + length * t, px = x + lean * length * t * t + sin(t * 4) * 4 * S, bend = flex * (1 + t * .8)
            points.push({ x: px, y: py, z, r: 1.2, birth: birth + t * .5, flex: bend })
            if (t < .1) continue
            const width = (1 - t) ** .7 * 31 * S + 4 * S
            for (let k = 0; k < 2; k++) {
                const a = r() * TAU, d = r() ** .6 * width, s = lerp(19, 9, t) * S * (.8 + r() * .4)
                const q = { x: px + cos(a) * d, y: py + sin(a) * 5 * S, z: z + abs(sin(a)) * 24 + 4, birth: birth + t * .6, flex: bend, layer }
                const turn = chain(turnZ(r() * TAU), turnX(.2)), tone = .1 - t * .22
                ids.push(this.addPetal(q, chain(turn, turnX(.3)), { L: s, W: s * .62, curl: .4, cup: .4, ramp, tone }))
                this.addPetal(q, chain(turn, turnZ(2.3), turnX(.6)), { L: s * .8, W: s * .5, curl: .5, cup: .5, ramp, tone: tone - .1 })
            }
        }
        this.addRibbon(points, layer, 'stem')
        for (let k = 0; k < 4; k++) {                                  // four places for the cursor to catch it
            this.blooms.push({ x: x + lean * length * (k / 4) ** 2, y: y + length * (k + .5) / 4, z, R: 24 * S * (1 - k * .18), birth: birth + .6, flex,
                ids: ids.slice(ids.length * k >> 2, ids.length * (k + 1) >> 2), lost: 0, layer })
        }
    }

    /* A flower on its own little stem, with a few leaves behind the bigger ones */
    addStalk(p, ox, oy, type, size, ramp, r, face) {
        const S = this.scale, layer = p.layer, R = size * S, z = p.z + 34 + R * .5
        const x1 = p.x + ox, y1 = p.y + oy, mx = p.x + ox * .3 + oy * .18, my = p.y + oy * .75, points = []
        if (layer < 2 && this.blocked(x1, y1, R * .9)) return
        for (let i = 0; i <= 10; i++) {
            const t = i / 10, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), c = t * t
            points.push({ x: a * p.x + b * mx + c * x1, y: a * p.y + b * my + c * y1, z: lerp(p.z, z - 6, t), r: 1.6 * S, birth: p.birth + t * .25, flex: p.flex * (1 + t * .15) })
        }
        if (hypot(ox, oy) > R * .4) this.addRibbon(points, layer, 'stem')
        if (type !== 'bud' && size > 26) for (let k = 0; k < 3; k++) {
            const a = k / 3 * TAU + r() * 1.4
            this.addLeaf({ x: x1 + cos(a) * R * .35, y: y1 + sin(a) * R * .35, z: z - 26 - R * .2, birth: p.birth + .25, flex: p.flex * 1.15, layer },
                cos(a), sin(a), R * (.95 + r() * .3), k ? 'leaf' : 'mint', r)
        }
        this.addBloom(type, { x: x1, y: y1, z, birth: p.birth + .35, flex: p.flex * 1.15, layer }, R, ramp, r,
            face || (type === 'bud' ? [ox / 60, -oy / 60 - .4] : undefined))
    }

    /* A whole vine: a smooth stem through the plan's points, then leaves, small flowers and tendrils along it, then the big blooms */
    addVine(v) {
        this.overWords = v.overWords                                   // only the vines in the title may touch words
        this.scale = this.fullScale * (v.size ?? 1)                    // everything on a small vine is small
        const S = this.scale, r = rng(v.seed), layer = v.layer || 0, look = tweaks.vines
        const line = smooth(v.pts.map(([x, y, z = 0]) => [x * this.width, y * this.height, z]))
        const length = [0]
        for (let i = 1; i < line.length; i++) length[i] = length[i - 1] + hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1])

        const total = length.at(-1), R = (v.r || 4) * S, z0 = [0, -190, -380][layer]
        const points = line.map(([x, y, depth], i) => {
            const s = length[i], t = s / total
            return { x: x + sin(s * .021 / S + v.seed) * look.waviness * S, y: y + cos(s * .017 / S + v.seed) * look.waviness * S, z: z0 + depth + sin(s * .013) * 12, layer,
                r: R * (1 - t * look.taper), birth: (v.clock || 0) * CLOCK + (v.delay || 0) + t * (v.speed || 1.7), flex: .15 + .85 * min(1, s / (260 * S)), t, s }
        })
        this.addRibbon(points, layer, 'stem')
        if (v.twine) this.addRibbon(points.map(p => {                  // a second, thinner stem wound around the first
            const a = p.s * .062 / S
            return { ...p, x: p.x + sin(a) * R * 1.7, y: p.y + sin(a + .6) * R * 1.2, z: p.z + cos(a) * 12, r: p.r * .5 }
        }), layer, 'leaf')

        const direction = i => {
            const a = points[max(0, i - 2)], b = points[min(points.length - 1, i + 2)], l = hypot(b.x - a.x, b.y - a.y) || 1
            return [(b.x - a.x) / l, (b.y - a.y) / l]
        }
        const kinds = v.small || [['rose', 17, 'cream'], ['bud', 17, 'pink'], ['daisy', 19, 'butter']]
        const leafSize = (v.leaf || 46) * S, gap = (v.gap || 27) * S
        let side = 1, nextLeaf = gap * r(), nextFlower = (v.fill || 1e9) * S * (.4 + r() * .5), nextTendril = look.tendrilGap * .58 * S * (.5 + r())

        points.forEach((p, i) => {
            const [dx, dy] = direction(i), nx = -dy, ny = dx
            if (p.s > nextLeaf) {
                nextLeaf += gap * (.7 + r() * .6); side = -side
                const size = leafSize * (.65 + r() * .6) * (1 - p.t * look.leafTaper), f = .35 + r() * .5
                this.addLeaf({ ...p, z: p.z + (r() < .5 ? 10 : -14), birth: p.birth + .1 }, nx * side + dx * f, ny * side + dy * f, size, v.green || 'leaf', r, v.heart ? 3 : 2)
                if (r() < look.doubleLeaves) this.addLeaf({ ...p, z: p.z - 22, birth: p.birth + .2 }, -nx * side + dx * f, -ny * side + dy * f, size * .75, r() < .5 ? 'mint' : 'leaf', r)
            }
            if (p.s > nextFlower) {
                nextFlower += v.fill * S * (.6 + r() * .8)
                const s = r() < .5 ? 1 : -1, d = lerp(...look.stalk, r()) * S, [type, size, ramp] = kinds[floor(r() * kinds.length)]
                this.addStalk(p, nx * s * d + dx * 12, ny * s * d + dy * 12, type, size * (.85 + r() * .4), ramp, r)
            }
            if (p.s > nextTendril) {
                nextTendril += look.tendrilGap * S * (.6 + r())
                const s = r() < .5 ? 1 : -1
                this.addTendril({ ...p, z: p.z + 14, birth: p.birth + .3 }, atan2(ny * s + dy, nx * s + dx), lerp(...look.tendril, r()) * S, s * (r() < .7 ? -1 : 1))
            }
        })

        for (const [t, type, size, ramp, ox = 0, oy = 0, face] of v.blooms || []) {
            const p = points[min(points.length - 1, round(t * (points.length - 1)))]
            if (type === 'raceme') this.addRaceme({ ...p, x: p.x + ox * S, z: p.z + 16, birth: p.birth + .2 }, size * S, ramp, r)
            else this.addStalk(p, ox * S, oy * S, type, size, ramp, r, face)
        }
    }
}

/* A Catmull-Rom curve through the points, with a sample about every 7 pixels */
function smooth(P) {
    const line = []
    for (let i = 0; i < P.length - 1; i++) {
        const a = P[max(0, i - 1)], b = P[i], c = P[i + 1], d = P[min(P.length - 1, i + 2)]
        const n = max(4, round(hypot(c[0] - b[0], c[1] - b[1]) / 7))
        for (let j = 0; j < n; j++) {
            const t = j / n
            const at = k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)
            line.push([at(0), at(1), at(2)])
        }
    }
    return line
}
