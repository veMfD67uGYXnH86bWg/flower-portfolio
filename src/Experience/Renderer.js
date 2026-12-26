import * as THREE from 'three/webgpu'
import Experience from './Experience.js'
import DitherPass from './shaders/DitherPass.js'

export default class Renderer {
    constructor() {
        this.experience = new Experience()
        this.canvas = this.experience.canvas
        this.sizes = this.experience.sizes
        this.stillness = this.experience.stillness

        this.front = this.experience.frontCanvas.getContext('2d')
        this.showFront = false                     // Garden.js switches it on when a card has vines
        this.look = { night: 0, muted: 0 }         // what it should become. What it is now: this.dither.look
        this.lookSeconds = 0
        this.needsRender = true
        this.setInstance()
        this.dither = new DitherPass(this.instance)
        this.resize()
    }

    setInstance() {
        this.instance = new THREE.WebGPURenderer({
            canvas: this.canvas,
            antialias: false,                      // smoothing would blur the dither
            powerPreference: 'low-power',          // it's only a background
        })
        // The palette already holds final screen colours, so three.js must not convert them
        this.instance.outputColorSpace = THREE.LinearSRGBColorSpace
        this.instance.setClearColor(0x000000, 1)   // black means "nothing here": the dither pass paints sky there
    }

    resize() {
        // One canvas pixel per dither cell, then CSS stretches it. This replaces the usual pixel ratio cap.
        const { columns, rows, cell } = this.sizes
        this.instance.setPixelRatio(1)
        this.instance.setSize(columns, rows, false)
        this.front.canvas.width = columns
        this.front.canvas.height = rows
        for (const { style } of [this.canvas, this.front.canvas]) {
            style.width = `${columns * cell}px`
            style.height = `${rows * cell}px`
        }
        this.dither.resize(columns, rows)
        this.needsRender = true
    }

    /* Fades the garden's colours to another look: day or night, muted or not */
    setLook({ night, muted }, seconds = 0) {
        this.look = { night: +night, muted: +muted }
        this.lookSeconds = this.stillness.matches ? 0 : seconds
    }

    updateLook() {
        const wanted = this.look, now = this.dither.look
        if (now.night === wanted.night && now.muted === wanted.muted) return
        const step = this.lookSeconds ? Math.min(.05, this.experience.time.delta * .001) / this.lookSeconds : 1   // after a hiccup, still fade rather than jump
        const toward = (from, to) => from < to ? Math.min(to, from + step) : Math.max(to, from - step)
        this.dither.setLook({ night: toward(now.night, wanted.night), muted: toward(now.muted, wanted.muted) })
        this.needsRender = true
    }

    update() {
        this.updateLook()
        if (this.stillness.matches && !this.needsRender) return   // a still picture is drawn once
        this.needsRender = false
        this.renderFront()
        this.dither.render(this.experience.scene, this.experience.camera.instance)
    }

    /* A renderer has one canvas, and the page's text lies on top of it. So the vines in front of the page are drawn
       on that same canvas first, copied to a second one that lies over the page, and then painted over. */
    renderFront() {
        const { front, dither } = this
        if (this.showFront || this.frontFilled) front.clearRect(0, 0, front.canvas.width, front.canvas.height)
        this.frontFilled = this.showFront
        if (!this.showFront) return
        dither.render(this.experience.frontScene, this.experience.camera.instance, dither.inFront)
        front.drawImage(this.canvas, 0, 0)
    }
}
