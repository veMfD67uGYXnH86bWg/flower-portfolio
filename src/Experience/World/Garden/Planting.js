import * as THREE from 'three/webgpu'
import FallingPetals from './FallingPetals.js'
import { PETAL_STRIDE, STEM_STRIDE } from './Planter.js'

/* The meshes for one picture: stems, petals, and petals falling off them.
   The garden has two: one behind the page, and one in front of it for the vines around the cards. */
export default class Planting {
    constructor(scene, petalMaterial, stemMaterial) {
        this.petalMaterial = petalMaterial
        this.petals = this.createPetalMesh(new Float32Array(PETAL_STRIDE))
        this.stems = new THREE.Mesh(new THREE.BufferGeometry(), stemMaterial)
        this.falling = new FallingPetals(array => this.createPetalMesh(array))
        this.blooms = []
        this.leaves = []

        for (const mesh of [this.stems, this.petals, this.falling.mesh]) {
            mesh.frustumCulled = false              // the shader moves everything, so three.js can't tell what's in view
            scene.add(mesh)
        }
    }

    /* Takes what a Planter made, and sends it to the GPU */
    fill(planter, page, screen) {
        this.blooms = planter.blooms
        this.leaves = planter.leaves
        // An empty buffer isn't allowed, so a garden without plants gets one petal of size 0, out of view
        this.fillPetals(this.petals, new Float32Array(planter.petals.length ? planter.petals : PETAL_STRIDE))
        this.fillStems(new Float32Array(planter.stems.length ? planter.stems : STEM_STRIDE * 3))
        this.falling.attach(this.petals.userData.petals, planter.fullScale, page, screen)
    }

    createPetalMesh(array) {
        const mesh = new THREE.Mesh(undefined, this.petalMaterial)
        this.fillPetals(mesh, array)
        return mesh
    }

    /* One small grid drawn once per petal ("instancing"), with 20 numbers telling each copy apart */
    fillPetals(mesh, array) {
        mesh.geometry.dispose()
        mesh.geometry = createPatch()
        const petals = new THREE.InstancedInterleavedBuffer(array, PETAL_STRIDE)
        petals.setUsage(THREE.DynamicDrawUsage)
        const names = ['petalRoot', 'petalTurn', 'petalSize', 'petalBend', 'petalExtra']
        names.forEach((name, i) => mesh.geometry.setAttribute(name, new THREE.InterleavedBufferAttribute(petals, 4, i * 4)))
        mesh.geometry.instanceCount = array.length / PETAL_STRIDE
        mesh.userData.petals = petals
    }

    fillStems(array) {
        const stems = new THREE.InterleavedBuffer(array, STEM_STRIDE)
        this.stems.geometry.dispose()
        this.stems.geometry = new THREE.BufferGeometry()
        this.stems.geometry.setAttribute('position', new THREE.InterleavedBufferAttribute(stems, 3, 0))
        this.stems.geometry.setAttribute('stemRadius', new THREE.InterleavedBufferAttribute(stems, 1, 3))
        this.stems.geometry.setAttribute('stemAcross', new THREE.InterleavedBufferAttribute(stems, 4, 4))
        this.stems.geometry.setAttribute('stemLook', new THREE.InterleavedBufferAttribute(stems, 2, 8))
    }
}

/* The petal patch: 6 by 8 squares. x runs -1 to 1 across, y runs 0 to 1 along. */
function createPatch() {
    const across = 6, along = 8, points = [], faces = []
    for (let j = 0; j <= along; j++) for (let i = 0; i <= across; i++) points.push(i / across * 2 - 1, j / along, 0)
    for (let j = 0; j < along; j++) for (let i = 0; i < across; i++) {
        const a = j * (across + 1) + i, b = a + across + 1
        faces.push(a, a + 1, b, b, a + 1, b + 1)
    }
    const patch = new THREE.InstancedBufferGeometry()
    patch.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
    patch.setIndex(faces)
    return patch
}
