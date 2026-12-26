import * as THREE from 'three/webgpu'
import { Discard, Fn, attribute, clamp, positionGeometry, vec3, vec4 } from 'three/tsl'

/* Stems and tendrils. Outputs (brightness, colour number), like PetalMaterial. */
export default class StemMaterial extends THREE.NodeMaterial {
    constructor(sway) {
        super()
        this.side = THREE.DoubleSide

        const radius = attribute('stemRadius', 'float')
        const across = attribute('stemAcross', 'vec4')     // direction x, y, which side (-1 or 1), birth
        const look = attribute('stemLook', 'vec2')         // flex, colour number

        this.positionNode = Fn(() => {
            const thickness = clamp(sway.age(across.w).div(.6), .85, 1)
            const edge = across.xy.mul(across.z).mul(radius).mul(thickness)
            return positionGeometry.add(vec3(sway.at(positionGeometry, look.x).add(edge), 0))
        })()

        this.fragmentNode = Fn(() => {
            Discard(sway.age(across.w).lessThan(0))       // the growing tip: anything born later isn't drawn yet
            return vec4(clamp(across.z.mul(-.5).add(.62), 0, 1), look.y.div(255), 0, 1)
        })()
    }
}
