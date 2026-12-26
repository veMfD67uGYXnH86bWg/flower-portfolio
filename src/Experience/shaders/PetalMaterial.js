import * as THREE from 'three/webgpu'
import { Fn, If, abs, attribute, clamp, cos, cross, dot, float, floor, fract, max, mix, normalize, positionGeometry, pow, select, sin, smoothstep, sqrt, step, varyingProperty, vec2, vec3, vec4 } from 'three/tsl'

/* Every petal, leaf and flower centre is this one patch, bent by the numbers it carries.
   It doesn't output a colour but (brightness, colour number): DitherPass turns those into colours. */
export default class PetalMaterial extends THREE.NodeMaterial {
    constructor(sway) {
        super()
        this.side = THREE.DoubleSide

        const root = attribute('petalRoot', 'vec4')       // x, y, z, birth
        const turn = attribute('petalTurn', 'vec4')       // rotation
        const size = attribute('petalSize', 'vec4')       // length, width, kind, colour number
        const bend = attribute('petalBend', 'vec4')       // distance from the centre, curl, cup, ruffle
        const extra = attribute('petalExtra', 'vec4')     // tone, attached, flex, seed
        const length = size.x, width = size.y, kind = size.z

        const rotate = v => v.add(cross(turn.xyz, cross(turn.xyz, v).add(v.mul(turn.w))).mul(2))

        /* across: -1 to 1 side to side, along: 0 at the base to 1 at the tip */
        const shape = Fn(([across, along]) => {
            const u = across, v = max(along, 0).toVar(), w = float(0).toVar(), y = v.toVar()
            If(kind.lessThan(.5), () => {                                                       // broad petal, notched tip
                w.assign(sqrt(max(0, pow(abs(pow(v, 1.3).mul(2).sub(1)), 2.5).oneMinus())).mul(mix(.4, 1, smoothstep(0, .62, v))))
                const middle = abs(u).oneMinus()
                y.mulAssign(middle.mul(middle).mul(v).mul(v).mul(v).mul(.17).oneMinus())
            }).ElseIf(kind.lessThan(1.5), () => {                                               // thin petal
                w.assign(pow(max(0, sin(pow(v, .85).mul(Math.PI))), .55))
            }).ElseIf(kind.lessThan(2.5), () => {                                               // pointed leaf
                w.assign(max(0, sin(pow(v, .72).mul(Math.PI))).mul(v.mul(-.3).add(1.08)))
            }).Else(() => {                                                                     // heart-shaped leaf
                w.assign(pow(max(0, sin(pow(v, .5).mul(Math.PI))), .85).mul(v.mul(-.35).add(1.1)))
                const base = max(0, v.oneMinus())
                y.subAssign(u.mul(u).mul(base).mul(base).mul(base).mul(.2))
            })
            const curl = bend.y.add(.001)
            const cup = bend.z.mul(width).mul(u).mul(u).mul(w)
            const ruffle = bend.w.mul(length).mul(sin(u.mul(6).add(extra.w.mul(40)))).mul(v).mul(v).mul(w)
            const petal = vec3(
                u.mul(w).mul(width),
                sin(curl.mul(y)).div(curl).mul(length).add(bend.x),
                cos(curl.mul(y)).oneMinus().div(curl).mul(length).add(cup).add(ruffle),
            )
            const theta = v.mul(1.75), phi = u.mul(Math.PI)                                     // or a dome, for flower centres
            const dome = vec3(sin(theta).mul(cos(phi)).mul(length), sin(theta).mul(sin(phi)).mul(length), cos(theta).mul(width))
            return select(kind.greaterThan(3.5), dome, petal)
        })

        const normalVarying = varyingProperty('vec3', 'vPetalNormal')

        this.positionNode = Fn(() => {
            const u = positionGeometry.x, v = positionGeometry.y, e = .02
            const age = clamp(sway.age(root.w).div(sway.open), 0, 1).oneMinus()
            const grown = age.mul(age).mul(age).oneMinus().mul(extra.y).toVar()

            // The normal comes from how the shape changes just beside this point
            const inside = clamp(v, .02, .97)
            const sideways = shape(u.add(e), inside).sub(shape(u.sub(e), inside))
            const upward = shape(u, inside.add(e)).sub(shape(u, inside.sub(e)))
            const normal = rotate(cross(sideways, upward)).toVar()
            const point = rotate(shape(u, v).mul(grown)).toVar()

            const offset = sway.at(root.xyz, extra.z).toVar()
            const tilt = vec3(offset.y, offset.x.negate(), offset.x.mul(.7)).mul(.014)          // petals lean as they're pushed
            point.addAssign(cross(tilt, point))
            normal.addAssign(cross(tilt, normal))
            normalVarying.assign(normal)

            // Not grown yet: park it far outside the view
            return select(grown.lessThan(.02), vec3(-1e5), root.xyz.add(vec3(offset, 0)).add(point))
        })()

        this.fragmentNode = Fn(() => {
            const u = positionGeometry.x, v = positionGeometry.y
            const facing = normalize(normalVarying.add(vec3(0, 0, 1e-5))).toVar()
            facing.assign(select(facing.z.lessThan(0), facing.negate(), facing))                // light both sides alike

            const light = dot(facing, normalize(vec3(-.45, -.62, .64))).mul(.5).add(.5)         // from the upper left
            const tone = pow(clamp(light, 0, 1), 1.5).mul(.82).add(.1).toVar()

            If(kind.greaterThan(3.5), () => {                                                   // speckled centre
                const speckle = fract(sin(dot(floor(vec2(u.mul(9), v.mul(6))), vec2(12.9, 78.2))).mul(43758.5))
                tone.addAssign(step(.55, speckle).mul(.28).sub(.16))
            }).ElseIf(kind.lessThan(1.5), () => {                                               // petal: dark throat, streaks, pale rim
                tone.addAssign(mix(-.42, .08, smoothstep(0, .6, v)))
                tone.subAssign(smoothstep(.3, 1, sin(u.mul(15).add(extra.w.mul(9)))).mul(v.oneMinus()).mul(.07))
                tone.addAssign(smoothstep(.8, 1, max(abs(u), v)).mul(.1))
            }).Else(() => {                                                                     // leaf: midrib and veins
                tone.addAssign(mix(-.16, .05, smoothstep(0, .5, v)))
                tone.addAssign(smoothstep(.05, .13, abs(u)).oneMinus().mul(.2))
                tone.subAssign(smoothstep(.55, 1, sin(v.mul(1.1).sub(abs(u).mul(.45)).mul(32))).mul(.13))
            })
            return vec4(clamp(tone.add(extra.x), 0, 1), size.w.div(255), 0, 1)
        })()
    }
}
