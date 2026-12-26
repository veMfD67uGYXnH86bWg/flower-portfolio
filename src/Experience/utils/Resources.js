import * as THREE from 'three/webgpu'
import EventEmitter from './EventEmitter.js'

/* Loads everything in sources.js into items[name], then emits 'ready'. */
export default class Resources extends EventEmitter {
    constructor(sources) {
        super()
        this.sources = sources
        this.items = {}
        this.load()
    }

    getLoader(type) {
        this.loaders ??= {}
        return this.loaders[type] ??= {
            gltfModel: loadModelLoader,
            texture: () => new THREE.TextureLoader(),
            cubeTexture: () => new THREE.CubeTextureLoader(),
            audio: () => new THREE.AudioLoader(),
        }[type]()
    }

    async load() {
        await Promise.all(this.sources.map(async ({ name, type, path }) => {
            try {
                const loader = await this.getLoader(type)
                this.items[name] = await loader.loadAsync(path)
            } catch (error) {
                console.error(`Could not load "${name}" (${path})`, error)   // carry on without it
            }
        }))
        // The await above always takes at least a moment, even with nothing to load,
        // so World has had time to subscribe
        this.trigger('ready')
    }
}

/* Only downloaded if a model is actually listed, so visitors don't pay for it otherwise.
   Compressed models also need the decoder: copy node_modules/three/examples/jsm/libs/draco/gltf/ into public/draco/ */
async function loadModelLoader() {
    const [{ GLTFLoader }, { DRACOLoader }] = await Promise.all([
        import('three/addons/loaders/GLTFLoader.js'),
        import('three/addons/loaders/DRACOLoader.js'),
    ])
    return new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath('/draco/'))
}
