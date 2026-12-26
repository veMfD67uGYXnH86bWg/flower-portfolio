import { TAU, chain, turnX, turnY, turnZ } from '../../utils/math.js'

/* The flower recipes. Every part is the same petal patch, bent and placed differently.
   add(p, turn, options)  adds a petal and returns its number
   p     where the flower sits    q  which way it faces    R  its radius    r  random numbers
   Each recipe returns the petals that are allowed to fall. */

const lift = (p, z, wait) => ({ ...p, z: p.z + z, birth: p.birth + wait })

export const FLOWERS = {
    // five broad petals, open face, ring of stamens
    rose(add, p, q, R, ramp, r) {
        const ids = []
        for (let i = 0; i < 5; i++) {
            ids.push(add(p, chain(chain(q, turnZ(i / 5 * TAU + r() * .14)), chain(turnX(.2 + r() * .14), turnY(.3 + r() * .1))),
                { L: R * (.94 + r() * .12), W: R * .56, r0: R * .06, curl: -.3 + r() * .3, cup: .2, ruffle: .06, ramp, seed: r() }))
        }
        add(lift(p, 0, .2), q, { kind: 4, L: R * .17, W: R * .2, ramp: 'gold' })
        for (let i = 0; i < 11; i++) {
            const a = i / 11 * TAU + r() * .3
            add(lift(p, 2, .3), chain(q, turnZ(a), turnX(.75 + r() * .3)),
                { kind: 1, L: R * (.32 + r() * .1), W: R * .045, r0: R * .08, ramp: 'gold', tone: .2 })
        }
        return ids
    },

    // packed rings, cupped tighter toward the middle
    peony(add, p, q, R, ramp, r) {
        const ids = []
        const rings = [[7, 1, .12, .3], [7, .86, .42, .5], [6, .7, .78, .7], [5, .52, 1.08, .8], [4, .34, 1.3, .8]]
        rings.forEach(([count, length, tilt, cup], k) => {
            for (let i = 0; i < count; i++) {
                const id = add(p, chain(chain(q, turnZ((i + k * .5) / count * TAU + r() * .2)), chain(turnX(tilt + r() * .12), turnY(.26))),
                    { L: R * length, W: R * length * .56, r0: R * .03, curl: .25 + k * .22, cup: cup * .55, ruffle: .05, ramp, tone: .06 - k * .035, seed: r() })
                if (k < 3) ids.push(id)
            }
        })
        return ids
    },

    daisy(add, p, q, R, ramp, r) {
        const ids = [], count = 13
        for (let k = 0; k < 2; k++) for (let i = 0; i < count; i++) {
            ids.push(add(p, chain(q, turnZ((i + k * .5) / count * TAU + r() * .1), turnX(.1 + k * .22 + r() * .1)),
                { kind: 1, L: R * (1 - k * .14), W: R * .13, r0: R * .1, curl: -.2 + r() * .4, cup: .3, ramp, tone: k * .06, seed: r() }))
        }
        add(lift(p, 1, 0), q, { kind: 4, L: R * .27, W: R * .2, ramp: 'gold' })
        return ids
    },

    bud(add, p, q, R, ramp, r) {
        const ids = []
        for (let i = 0; i < 4; i++) {
            ids.push(add(p, chain(q, turnZ(i / 4 * TAU + r() * .2), turnX(1.12)), { L: R, W: R * .5, curl: .75, cup: .7, ramp, seed: r() }))
        }
        for (let i = 0; i < 4; i++) {
            add(p, chain(q, turnZ((i + .5) / 4 * TAU), turnX(.95)), { kind: 2, L: R * .62, W: R * .2, curl: .3, ramp: 'leaf' })
        }
        return ids
    },
}
