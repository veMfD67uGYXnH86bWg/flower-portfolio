import * as THREE from 'three/webgpu'
import { positionGeometry, vec4 } from 'three/tsl'

/* Invisible rectangles where the project cards are. They fill the depth buffer but not the picture,
   so the parts of a vine that pass behind a card are hidden, exactly as if the HTML card stood in the scene. */
export default class CardMask {
    constructor(scene) {
        const material = new THREE.NodeMaterial()
        material.side = THREE.DoubleSide
        material.positionNode = positionGeometry
        material.fragmentNode = vec4(0, 0, 0, 1)    // colour number 0: "nothing here"

        this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), material)
        this.mesh.frustumCulled = false
        scene.add(this.mesh)
    }

    fill(cards) {
        const corners = cards.flatMap(({ box: [left, top, right, bottom] }) =>
            [left, top, 0, right, top, 0, left, bottom, 0, left, bottom, 0, right, top, 0, right, bottom, 0])
        this.mesh.visible = cards.length > 0
        this.mesh.geometry.dispose()
        this.mesh.geometry = new THREE.BufferGeometry()
        this.mesh.geometry.setAttribute('position', new THREE.Float32BufferAttribute(corners.length ? corners : new Array(9).fill(0), 3))
    }
}
