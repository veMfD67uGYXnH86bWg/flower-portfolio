import { TAU, clamp, lerp, rng } from '../../utils/math.js'
import { tweaks } from './settings.js'

const { sin, cos, min, max, hypot, floor, ceil, round, atan2, exp, PI } = Math

/* ---------- the planting plan, made up fresh on every load ----------
   Returns a list of vines for Planter.js to dress with leaves and flowers. Everything is measured in
   pixels here (S is the garden's scale) and turned into fractions of the page at the end.
   blooms: [place along the vine 0-1, kind, size, colour, offset x, offset y] */
const COLOURS = ['pink', 'peri', 'butter', 'peach', 'cream', 'lilac', 'coral']   // of the flowers, see palette.js

/* The parts of the page that grow and unwind on their own, each with its own clock (see Sway.js).
   Long sections are cut into pieces of about a screen, so what you can't see isn't all grown at once.
   Clock number = place in this list. The cards take the numbers after it. */
export function createRegions({ zones, footer, screen }) {
    const pieces = zones.flatMap(({ top, bottom }) => {
        const count = max(1, round((bottom - top) / screen)), size = (bottom - top) / count
        return Array.from({ length: count }, (_, i) => ({ top: top + size * i, bottom: top + size * (i + 1) }))
    })
    return [...pieces, footer]
}

/* A vine in the title takes this long on its clock. The clock isn't run by time but by how much has been typed (see Garden.js),
   so it only has to be long next to the time a petal takes to open. */
export const ROLE_TIME = 10

/* height is the whole page, screen is one window. zones, cards and roles come from measurePage.js */
export function createPlan({ seed, width: W, height: H, screen, scale: S, zones, regions, cards, roles }) {
    let r = rng(seed)
    // Each part draws from its own random numbers. So if one changes height, the others keep their plants.
    const part = number => { r = rng(seed * 101 + number) }
    const R = (a, b) => a + (b - a) * r(), I = ([a, b]) => floor(R(a, b + 1)), coin = (p = .5) => r() < p
    const one = a => a[floor(r() * a.length)], wide = W > screen, out = []
    // each garden leans on one colour, with a second in support and two as accents
    const bag = COLOURS.slice(), [c1, c2, c3, c4] = [0, 0, 0, 0].map(() => bag.splice(floor(r() * bag.length), 1)[0])
    const colour = () => { const k = r(); return k < .42 ? c1 : k < .72 ? c2 : k < .88 ? c3 : c4; }
    const small = big => [['rose', 17 * big, colour()], ['daisy', 18 * big, colour()], ['rose', 15 * big, colour()], ...(big > 1 ? [] : [['bud', 17, c1]])]
    const add = (path, v) => out.push({ seed: floor(r() * 1e6), ...v, pts: path.map(([x, y, z = 0]) => [x / W, y / H, z]) })

    const FOOTER_CLOCK = regions.length - 1
    const clockAt = y => max(0, regions.findIndex((region, i) => y < region.bottom || i === FOOTER_CLOCK - 1))
    const { title: tt, background: bg, footer: ft, climbers: cl, wisteria: wi, cards: cd, timing, vines } = tweaks

    /* a stem that bends more and more tightly as it goes, so it ends up rolled in on itself */
    function roll(x, y, a, length, open, tight, turn, ease = 1.4, step = 26 * S) {
        const n = max(6, round(length / step)), path = []
        for (let i = 0; i <= n; i++) { path.push([x, y]); const t = i / n
            a += turn * vines.steepness * step / lerp(open, tight, t ** (1 / ease)); x += cos(a) * step; y += sin(a) * step; }
        return path
    }

    /* big flowers along a path, unevenly spaced and never on top of one another */
    const placed = []
    function flowers(path, every, size, lift) {
        const len = path.slice(1).reduce((s, p, i) => s + hypot(p[0] - path[i][0], p[1] - path[i][1]), 0), list = []
        for (let s = R(.3, .8) * every; s < len; s += every * R(.7, 1.35)) {
            const t = min(1, s / len), p = path[round(t * (path.length - 1))]
            const kind = one(['peony', 'rose', 'rose', 'peony', 'daisy']), z = R(...size) * (kind === 'peony' ? 1.2 : kind === 'daisy' ? .85 : 1)
            const ox = R(-26, 26), oy = -R(...lift), x = p[0] + ox * S, y = p[1] + oy * S
            if (x < -z * S * .3 || x > W + z * S * .3 || y > H + z * S * .2 || placed.some(q => hypot(q[0] - x, q[1] - y) < (q[2] + z) * S * .72)) continue
            placed.push([x, y, z]); list.push([t, kind, z, colour(), ox, oy])
        }
        return list
    }

    /* ---- the footer: the heavy planting ---- */
    const tall = clamp(screen / (860 * S), .8, 1.5), [lo, hi] = ft.height.map(v => v * S * tall)
    part(1)
    const heap = [R(0, 1), R(0, .35), R(0, 1)]                // how much it piles up at the left, middle and right
    const ground = x => { const u = clamp(x / W, 0, 1), g = c => exp(-(((u - c) / .2) ** 2)); return heap[0] * g(.02) + heap[1] * g(.5) + heap[2] * g(.98); }
    function along(fromLeft, reach, base) {
        const f = R(1.4, 2.6), p1 = r() * TAU, p2 = r() * TAU, x1 = W * reach + 50 * S, n = max(5, round(x1 / (70 * S))), path = []
        for (let i = 0; i <= n; i++) { const d = -50 * S + x1 * i / n, x = fromLeft ? d : W - d
            path.push([x, H - base * (.62 + .24 * sin(d / W * TAU * f + p1) + .14 * sin(d / W * TAU * f * 2.3 + p2)) - ground(x) * hi * ft.pile]); }
        if (reach < 1) {                                         // stops inside the page: lift the tip and roll it up
            const a = path[n - 1], b = path[n], t = fromLeft ? -1 : 1
            path.push(...roll(b[0], b[1], atan2(b[1] - a[1], b[0] - a[0]), R(...ft.tipLength) * S, 210 * S, ft.tipCurve * S, t).slice(1))
        }
        return path
    }
    function footer() {
        const nBig = I(ft.count), first = coin()
        for (let i = 0; i < nBig; i++) {
            const path = along(i % 2 ? !first : first, i < 1 ? 1.06 : R(.45, .85), R(lo, hi))
            add(path, { clock: FOOTER_CLOCK, r: R(...ft.thickness), twine: 1, leaf: R(...ft.leaf), gap: ft.leafGap, fill: ft.flowerGap, heart: coin(ft.hearts), delay: timing.footerWait + i * .1, speed: timing.footer, small: small(ft.flower), blooms: flowers(path, ft.bloomGap * S, ft.bloom, ft.bloomLift) })
        }
        if (nBig) { const path = along(coin(), 1.06, hi * R(...ft.backHeight))      // a paler row behind, for depth
            add(path, { clock: FOOTER_CLOCK, layer: 1, r: 4, leaf: 52, gap: 26, fill: 120, delay: timing.footerWait * .75, speed: timing.background, green: 'mint', small: small(ft.flower), blooms: flowers(path, ft.backGap * S, ft.backBloom, [8, 34]) }); }
    }

    /* ---- small vines: try many, keep the ones that stay off the words and out of the middle ---- */
    const curls = []
    const inBox = (b, x, y, m) => b && x > b[0] - m && x < b[2] + m && y > b[1] - m && y < b[3] + m
    const quiet = (x, y) => {                                  // 0 out at the edges, rising toward the middle and the words
        const zone = zones.find(z => y < z.bottom)
        if (!zone) return 0
        const e = 1 - hypot((x / W - .5) / (wide ? .33 : .36), ((y - zone.top) / (zone.bottom - zone.top) - .44) / .36)
        return max(0, e) * 3 * bg.middle + (inBox(zone.words, x, y, bg.words * S) ? 2.5 : 0)
    }
    function best(tries, make, zone) {                          // zone: the section it should stay in
        let win = null
        for (let k = 0; k < tries; k++) { const c = make(), p = c.path, n = p.length
            const mid = p.slice(n >> 1).reduce((s, q) => [s[0] + q[0] / (n - (n >> 1)), s[1] + q[1] / (n - (n >> 1))], [0, 0])
            let cost = r() * .25
            for (const [x, y] of p) cost += (quiet(x, y) * 3 + (x < 0 || x > W || y < -10 ? .55 : 0) + (y > H - hi ? .5 : 0) + (zone && (y > zone.bottom || y < zone.top - 40) ? 1.2 : 0)) / n
            for (const q of curls) cost += max(0, 1 - hypot(q[0] - mid[0], q[1] - mid[1]) / (bg.apart * S + 1)) * 1.6
            if (!win || cost < win.cost) win = { ...c, cost, mid }; }
        if (win.cost > bg.crowding) return null                         // nowhere good left: leave the gap
        curls.push(win.mid); return win.path
    }
    const edge = ({ top, bottom }) => {                        // a spot just outside the left or right edge, or the top of the page, heading in
        const side = (bottom - top) * .92, across = top ? 0 : W
        const k = r() * (across + 2 * side), o = 30 * S, tilt = R(-bg.tilt, bg.tilt)
        return k < side ? [-o, top + k, tilt] : k < side + across ? [k - side, -o, PI / 2 + tilt] : [W + o, top + k - side - across, PI + tilt]
    }
    function climbers() {
        for (let i = I(cl.count); i--;) {
            const path = best(40, () => { const left = coin(), x = left ? R(-.03, .1) * W : R(.88, 1.03) * W
                    return { path: roll(x, H + 20 * S, -PI / 2 + R(-.35, .35), R(...cl.length) * S * min(1.15, tall), R(...cl.rootCurve) * S, R(...cl.tipCurve) * S, coin() ? 1 : -1, cl.curling) }; })
            if (path) add(path, { clock: FOOTER_CLOCK, layer: 1, r: cl.thickness, leaf: R(...cl.leaf), gap: cl.leafGap, fill: cl.flowerGap, delay: timing.footerWait * .75, speed: timing.background, green: 'mint', small: small(1), blooms: flowers(path, cl.bloomGap * S, cl.bloom, [0, 16]) })
        }
    }
    function background(zone) {
        const screens = (zone.bottom - zone.top) / screen
        const count = I(bg.count) * clamp(W / screen / 1.6, .7, 1.3) * (zone.top ? screens * .6 : max(1, screens * .7))
        for (let i = round(count); i--;) {
            const path = best(50, () => { const [x, y, a] = edge(zone); return { path: roll(x, y, a, R(...bg.length) * S, R(...bg.rootCurve) * S, R(...bg.tipCurve) * S, coin() ? 1 : -1, R(...bg.curling)) }; }, zone)
            if (path) add(path, { clock: clockAt(path[0][1]), layer: 2, r: R(...bg.thickness), leaf: R(...bg.leaf), gap: R(...bg.leafGap), fill: R(...bg.flowerGap), delay: r() * timing.stagger, speed: timing.background, small: small(bg.flower) })
        }
    }

    /* ---- small vines wound around a project card ----
       They follow its outline and swing across the edge: in front of the card, back out, behind it, back out, and so on.
       z does that: the card itself is at 0 (see CardMask.js), so a positive z passes in front and a negative one behind. */
    function card(box, clock) {
        const s = S * cd.size, edge = outline(box, 22 * s), n = I([cd.count, cd.count]), pairs = max(1, ceil(n / 2))
        const first = edge.length * (coin() ? .5 : .75) + R(-60, 60) * s         // near one of the bottom corners
        for (let i = 0; i < n; i++) {
            const way = i % 2 ? -1 : 1, start = first + edge.length * floor(i / 2) / pairs
            const length = edge.length / max(2, n) * cd.around * R(.92, 1.04), steps = max(6, ceil(length / (18 * s))), path = []
            for (let k = 0; k <= steps; k++) {
                const d = length * k / steps, swing = TAU * d / (cd.turns * s * 2)
                const [x, y, outX, outY] = edge.at(start + way * d), out = (cd.outside + cd.width * cos(swing)) * s * 2
                path.push([x + outX * out, y + outY * out, cd.depth * sin(swing / 2)])
            }
            const [[ax, ay], [bx, by, bz]] = path.slice(-2)             // roll up the tip, away from the card
            const tip = roll(bx, by, atan2(by - ay, bx - ax), R(...cd.tipLength) * s, 170 * s, R(...cd.tipCurve) * s, -way, 1.4, 20 * s).slice(1)
            path.push(...tip.map(([x, y], k) => [x, y, lerp(bz, 20, min(1, k / 4))]))
            const blooms = Array.from({ length: cd.blooms }, (_, k) =>
                [(k + R(.2, .8)) / cd.blooms * .85, one(['rose', 'peony', 'daisy', 'rose']), R(...cd.bloom), colour(), R(-10, 10), R(-10, 10)])
            add(path, { front: true, clock, size: cd.size, r: cd.thickness, leaf: R(...cd.leaf), gap: cd.leafGap, fill: R(...cd.flowerGap), delay: R(0, .15), speed: timing.cards, small: small(cd.flower), blooms })
        }
    }

    function wisteria() {
        if (!wide || !coin(wi.chance)) return
        const n = I(wi.count), y = R(...wi.top) * S, w = R(...wi.width) * W, path = []
        for (let i = 0; i <= 5; i++) path.push([W + 40 * S - (w + 40 * S) * i / 5, y + R(-14, 16) * S])
        const c = one([c1, c2, 'peri', 'lilac'])
        add(path, { clock: 0, r: 4.5, leaf: 44, gap: 25, fill: 1e9, delay: timing.stagger * 1.5, speed: timing.background, blooms: Array.from({ length: n }, (_, i) => [(i + R(.35, .85)) / n, 'raceme', R(...wi.length), c]) })
    }

    /* ---- a fine vine waving through a typed line of the title, behind the letters, with a few curling side shoots ---- */
    function role([left, top, right, bottom], clock) {
        const h = bottom - top, s = tt.size * h / 110, p1 = r() * TAU, p2 = r() * TAU, k = TAU / (tt.waveLength * h)
        const look = { overWords: true, clock, layer: 1, size: s / S, leaf: R(...tt.leaf), gap: tt.leafGap, small: small(tt.flower) }
        const steps = max(6, ceil((right - left) / (h * .22))), path = []
        for (let i = 0; i <= steps; i++) {
            const x = lerp(left, right, i / steps), d = x - left
            path.push([x, top + h * (tt.height + tt.wave * (.75 * sin(d * k + p1) + .25 * sin(d * k * 2.3 + p2)))])
        }
        add(path, { ...look, r: tt.thickness, fill: R(...tt.flowerGap), speed: ROLE_TIME })
        const n = I(tt.sprigs)
        for (let i = 0; i < n; i++) {
            const t = (i + R(.15, .75)) / n, at = min(steps - 1, round(t * steps)), [x, y] = path[at], [nx, ny] = path[at + 1], turn = i % 2 ? 1 : -1
            const shoot = roll(x, y, atan2(ny - y, nx - x) + turn * R(.2, .6), R(...tt.sprig) * s, 110 * s, 22 * s, turn, 1.6, 16 * s)
            add(shoot, { ...look, r: tt.thickness * .7, fill: R(...tt.flowerGap) * .6, delay: at / steps * ROLE_TIME, speed: 1 })
        }
    }

    // Later vines avoid earlier ones, so the heavy ones go first
    footer(); climbers()
    zones.forEach((zone, i) => { part(10 + i); background(zone) })
    part(2); wisteria()
    cards.forEach(({ box }, i) => { part(100 + i); card(box, regions.length + i) })
    roles.forEach((box, i) => { part(200 + i); role(box, regions.length + cards.length + i) })
    return out.sort((a, b) => (b.layer || 0) - (a.layer || 0))
}

/* A walk along a box with rounded corners. at(distance) gives x, y and the direction pointing out of the box. */
function outline([left, top, right, bottom], radius) {
    const w = right - left - 2 * radius, h = bottom - top - 2 * radius, arc = PI / 2 * radius
    const sides = [[left + radius, top, 1, 0, w], [right, top + radius, 0, 1, h], [right - radius, bottom, -1, 0, w], [left, bottom - radius, 0, -1, h]]
    const length = 2 * (w + h) + 4 * arc
    return {
        length,
        at(distance) {
            let d = ((distance % length) + length) % length
            for (const [x, y, dx, dy, side] of sides) {                 // clockwise from the top left, so out is to the left: (dy, -dx)
                if (d <= side) return [x + dx * d, y + dy * d, dy, -dx]
                d -= side
                if (d <= arc) {
                    const a = d / radius, outX = dy * cos(a) + dx * sin(a), outY = -dx * cos(a) + dy * sin(a)
                    return [x + dx * side + (outX - dy) * radius, y + dy * side + (outY + dx) * radius, outX, outY]
                }
                d -= arc
            }
            return this.at(0)
        },
    }
}
