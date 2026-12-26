import { TAU, clamp, lerp, chain, normalize, rotate } from '../../utils/math.js'
import { PETAL_STRIDE as STRIDE } from './Planter.js'
import { tweaks } from './settings.js'

const { sin, cos, min, ceil, floor, random } = Math
const between = ([a, b]) => a + (b - a) * random()
const MOST = 40, FRONT = 230, ATTACHED = 17        // ATTACHED: where Planter.addPetal keeps that number

/* Petals that let go, drift down, and grow back.
   A falling petal is a copy in a small second mesh; the one on the plant is shrunk to nothing until it regrows. */
export default class FallingPetals {
    constructor(createMesh) {
        this.mesh = createMesh(new Float32Array(MOST * STRIDE))
        this.mesh.visible = false
        this.loose = []
        this.regrowing = []
    }

    /* A new garden: forget the old one's petals */
    attach(petals, scale, page, screen) {
        this.petals = petals                       // the plants' interleaved buffer
        this.scale = scale
        this.page = page
        this.screen = screen
        this.fade = 1                              // 0 makes petals in the air vanish, when their garden leaves
        this.loose.length = this.regrowing.length = 0
        this.mesh.visible = false
    }

    setAttached(id, amount) {
        const index = id * STRIDE + ATTACHED
        this.petals.array[index] = amount
        this.petals.addUpdateRange(index, 1)       // send this one number to the GPU, not the whole garden
        this.petals.needsUpdate = true
    }

    /* plant: an entry of Planter's blooms or leaves. Returns whether a petal fell. */
    drop(plant, vx, vy, push) {
        const all = this.petals.array
        const left = plant.ids.filter(id => all[id * STRIDE + ATTACHED] === 1)
        const bare = !plant.leaf && plant.lost >= ceil(plant.ids.length * .18)   // never pluck a flower bald
        if (!left.length || bare || this.loose.length >= MOST) return false

        const id = left[floor(random() * left.length)], data = all.slice(id * STRIDE, (id + 1) * STRIDE)
        const turn = [...data.slice(4, 8)], middle = rotate(turn, [0, data[12] + data[8] * .5, 0])
        data[12] = -data[8] * .5                   // spin around its middle rather than its base
        data[3] = -9                               // already grown
        data[18] = 0                               // no longer sways with the plant
        this.setAttached(id, 0)
        plant.lost++
        this.loose.push({
            data, plant, id, turn,
            x: data[0] + middle[0] + push[0] * plant.flex, y: data[1] + middle[1] + push[1] * plant.flex, end: min(this.page + 60, data[1] + this.screen * tweaks.falling.distance),   // on a long page, don't fall all the way down
            z: data[2] + middle[2] + 8,
            vx: clamp(vx * .12, -70, 70), vy: clamp(vy * .08, -40, 30) - 12,
            spin: [1, 1, .6].map(k => (random() - .5) * 3.4 * k * tweaks.falling.spin), phase: random() * TAU, age: 0, speed: (plant.leaf ? 16 : 0) + between(tweaks.falling.speed),
        })
        return true
    }

    update(seconds) {
        for (let n = this.loose.length; n--;) {
            const p = this.loose[n]
            p.age += seconds
            const swing = p.age * 1.9 + p.phase
            p.vy += (p.speed - p.vy) * seconds * 1.6
            p.vx += (sin(swing) * tweaks.falling.swing + 8 - p.vx) * seconds * 1.8
            p.x += p.vx * seconds
            p.y += p.vy * seconds
            p.z += (FRONT - p.z) * seconds * 1.2
            const [a, b, c] = p.spin.map((v, k) => (v + (k === 2 ? cos(swing) * .5 : 0)) * seconds / 2)
            p.turn = normalize(chain([a, b, c, 1], p.turn))
            if (p.y > p.end) {
                this.loose.splice(n, 1)
                this.regrowing.push({ plant: p.plant, id: p.id, wait: between(tweaks.falling.regrow), size: 0 })
            }
        }

        for (let n = this.regrowing.length; n--;) {
            const g = this.regrowing[n]
            if ((g.wait -= seconds) > 0) continue
            g.size = min(1, g.size + seconds / 2.4)
            this.setAttached(g.id, g.size < 1 ? g.size * .999 : 1)
            if (g.size === 1) { g.plant.lost--; this.regrowing.splice(n, 1) }
        }

        const buffer = this.mesh.userData.petals
        this.loose.forEach((p, n) => {
            p.data.set([p.x, p.y, p.z], 0)
            p.data.set(p.turn, 4)
            p.data[ATTACHED] = lerp(1, min(1, 34 * this.scale / p.data[8]), min(1, p.age * 1.4)) * this.fade * clamp((p.end - p.y) / 90, 0, 1)   // big petals shrink a little as they go
            buffer.array.set(p.data, n * STRIDE)
        })
        this.mesh.geometry.instanceCount = this.loose.length
        this.mesh.visible = this.loose.length > 0
        if (this.loose.length) buffer.needsUpdate = true
    }
}
