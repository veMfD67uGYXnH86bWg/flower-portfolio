import * as THREE from 'three/webgpu'
import Debug from './utils/Debug.js'
import Sizes from './utils/Sizes.js'
import Time from './utils/Time.js'
import Input from './utils/Input.js'
import Resources from './utils/Resources.js'
import Camera from './Camera.js'
import Renderer from './Renderer.js'
import World from './World/World.js'
import sources from './sources.js'

let instance = null

export default class Experience {
    constructor(canvas, frontCanvas) {
        if (instance) return instance
        instance = this

        this.canvas = canvas
        this.frontCanvas = frontCanvas             // lies over the page, for vines that pass in front of it
        this.running = false                       // true once the GPU is ready and frames are being drawn

        // Visitors who ask for reduced motion get a still garden
        this.stillness = matchMedia('(prefers-reduced-motion: reduce)')

        this.debug = new Debug()
        this.sizes = new Sizes()
        this.time = new Time()
        this.input = new Input()
        this.scene = new THREE.Scene()
        this.frontScene = new THREE.Scene()
        this.resources = new Resources(sources)
        this.camera = new Camera()
        this.renderer = new Renderer()
        this.world = new World()

        this.sizes.on('resize', () => this.resize())
        this.start()
    }

    // WebGPU starts up asynchronously, so the loop waits for it
    async start() {
        try {
            await this.renderer.instance.init()
        } catch (error) {
            console.warn('No WebGPU or WebGL 2 here, showing the page without the garden.', error)
            return
        }
        await this.debug.watch(this.renderer.instance)
        this.running = true
        this.time.on('tick', () => this.update())
    }

    resize() {
        this.camera.resize()
        this.renderer.resize()
    }

    update() {
        this.camera.update()
        this.world.update()
        this.renderer.update()
        this.debug.update()
    }
}
