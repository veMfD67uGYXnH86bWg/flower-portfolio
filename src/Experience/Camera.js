import * as THREE from 'three/webgpu'
import Experience from './Experience.js'

/* A flat camera measured in CSS pixels: (0, 0) is the top left of the page and y goes down, like in CSS.
   That lets the garden line itself up with the HTML. z comes toward the viewer, from -1000 to 1000. */
export default class Camera {
    constructor() {
        this.experience = new Experience()
        this.sizes = this.experience.sizes

        this.instance = new THREE.OrthographicCamera(0, 1, 0, 1, 0, 2000)
        this.instance.position.z = 1000
        this.experience.scene.add(this.instance)
        this.resize()
    }

    resize() {
        // The grid can stick out of the page by a fraction of a cell, so use its size, not the page's
        this.instance.right = this.sizes.columns * this.sizes.cell
        this.instance.bottom = this.sizes.rows * this.sizes.cell
        this.instance.updateProjectionMatrix()
    }

    update() {}
}
