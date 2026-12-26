import * as THREE from 'three/webgpu'
import { Fn, float, floor, int, sin, texture, uniform, uniformArray, vec2 } from 'three/tsl'

/* Plants can grow at different moments: each section of the page, each card. Each of those has a clock.
   A plant's birth holds both its clock and its time: 2003.5 is 3.5 seconds on clock number 2. */
export const CLOCK = 1000
export const MOST_CLOCKS = 64

/* How plants move: a slow wind plus the cursor's push. Petals and stems share it, so they never come apart. */
export default class Sway {
    constructor(springs) {
        this.time = uniform(0)                        // seconds, always forward: drives the wind
        this.clocks = uniformArray(new Array(MOST_CLOCKS).fill(0), 'float')   // seconds of growth. Run one backwards to un-grow its plants
        this.open = uniform(.9)                       // how many seconds a petal takes to open
        this.wind = uniform(0)
        this.view = uniform(new THREE.Vector2(1, 1))

        // How long ago something was born, in seconds. Negative: not yet
        this.age = birth => {
            const clock = floor(float(birth).div(CLOCK).add(.5))
            return this.clocks.element(int(clock)).sub(float(birth).sub(clock.mul(CLOCK)))
        }

        // point: where on the page, z toward the viewer. flex: 0 stiff, 1 loose. Gives an offset in pixels.
        this.at = Fn(([point, flex]) => {
            const t = this.time
            const wind = vec2(
                sin(t.mul(.8).add(point.x.mul(.005)).add(point.y.mul(.004))).add(sin(t.mul(1.7).add(point.y.mul(.011))).mul(.5)),
                sin(t.mul(.9).add(point.x.mul(.008)).sub(point.y.mul(.003))).mul(.5),
            )
            const push = texture(springs, point.xy.div(this.view)).level(0).xy
            // nearer plants (higher z) move a little more, which gives depth
            return wind.mul(this.wind).mul(point.z.mul(.001).add(1)).add(push.mul(point.z.mul(.0016).add(1))).mul(flex)
        })
    }
}
