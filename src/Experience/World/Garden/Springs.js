import * as THREE from 'three/webgpu'
import { clamp } from '../../utils/math.js'

const COLUMNS = 48, ROWS = 96

/* An invisible sheet of springs over the page. The cursor pushes it, and every plant reads how far
   the sheet has moved under it. So the cost is the same for ten petals or ten thousand. */
export default class Springs {
    constructor() {
        this.offset = new Float32Array(COLUMNS * ROWS * 2)
        this.velocity = new Float32Array(COLUMNS * ROWS * 2)

        // Half floats, because GPUs can always blend smoothly between those (not so for full floats)
        this.texture = new THREE.DataTexture(new Uint16Array(COLUMNS * ROWS * 2), COLUMNS, ROWS, THREE.RGFormat, THREE.HalfFloatType)
        this.texture.magFilter = this.texture.minFilter = THREE.LinearFilter
        this.texture.needsUpdate = true
        this.resize(1, 1)
    }

    resize(width, height) {
        this.width = width
        this.height = height
    }

    push(x, y, vx, vy, radius) {
        const { width: W, height: H } = this
        const x0 = Math.max(0, Math.floor((x - radius * 2) / W * COLUMNS)), x1 = Math.min(COLUMNS - 1, Math.ceil((x + radius * 2) / W * COLUMNS))
        const y0 = Math.max(0, Math.floor((y - radius * 2) / H * ROWS)), y1 = Math.min(ROWS - 1, Math.ceil((y + radius * 2) / H * ROWS))
        for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
            const dx = (i + .5) / COLUMNS * W - x, dy = (j + .5) / ROWS * H - y, k = (j * COLUMNS + i) * 2
            const strength = Math.exp(-(dx * dx + dy * dy) / (radius * radius))
            this.velocity[k] += vx * strength
            this.velocity[k + 1] += vy * strength
        }
    }

    /* A gust across the whole page */
    breeze(strength) {
        for (let k = 0; k < this.velocity.length; k += 2) this.velocity[k] += (60 + 40 * Math.sin(k * .13)) * strength
    }

    at(x, y) {
        const i = clamp(Math.floor(x / this.width * COLUMNS), 0, COLUMNS - 1), j = clamp(Math.floor(y / this.height * ROWS), 0, ROWS - 1), k = (j * COLUMNS + i) * 2
        return [this.offset[k], this.offset[k + 1]]
    }

    update(seconds, { settle, stiffness, furthest: limit, movement }) {
        const furthest = limit * Math.max(1, movement)
        const { offset, velocity } = this, half = seconds / 2
        for (let step = 0; step < 2; step++) for (let k = 0; k < offset.length; k++) {   // two half steps stay stable on slow frames
            velocity[k] += (-stiffness * offset[k] - settle * velocity[k]) * half
            offset[k] = clamp(offset[k] + velocity[k] * half, -furthest, furthest)
        }
        this.upload()
    }

    reset() {
        this.offset.fill(0)
        this.velocity.fill(0)
        this.upload()
    }

    upload() {
        const data = this.texture.image.data
        for (let k = 0; k < data.length; k++) data[k] = THREE.DataUtils.toHalfFloat(this.offset[k])
        this.texture.needsUpdate = true
    }
}
