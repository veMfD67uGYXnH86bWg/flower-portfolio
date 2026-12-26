import * as THREE from 'three/webgpu'
import { Fn, abs, clamp, float, floor, int, ivec2, max, min, screenCoordinate, select, sin, smoothstep, textureLoad, uniform, uniformArray, vec4 } from 'three/tsl'
import { palettePixels, rampIndex } from '../World/Garden/palette.js'
import { tweaks } from '../World/Garden/settings.js'

const FAR = 1e6                                     // an edge that isn't there

/* Draws the scene to a small off-screen picture, then paints it on the canvas with four shades per colour.
   Each pixel of the picture says how bright (red) and which colour (green), not the colour itself. */
export default class DitherPass {
    constructor(renderer) {
        this.renderer = renderer

        this.target = new THREE.RenderTarget(1, 1, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })
        this.target.depthTexture = new THREE.DepthTexture(1, 1, THREE.UnsignedIntType)

        const { data, width, height } = palettePixels()
        this.palette = new THREE.DataTexture(data, width, height)
        this.palette.needsUpdate = true

        this.size = uniform(new THREE.Vector2(1, 1))
        this.settings = Object.fromEntries(['shadow', 'outline', 'light', 'bands', 'edgeWidth', 'edgeHeight', 'edgeLine', 'edgeShade'].map(name => [name, uniform(0)]))
        this.cardShadow = uniform(new THREE.Vector4())                 // what a vine drops on a card: colour and strength
        this.look = { night: 0, muted: 0 }                             // from 0 to 1, see palette.js
        this.edges = uniformArray([FAR, FAR, FAR], 'float')            // where the 2nd and 3rd section start, in dots. The last one stays FAR
        this.skies = uniformArray([0, 0, 0], 'float')                  // colour number of each section's sky

        // The same painting twice: behind the page with a sky, and in front of it see-through
        this.behind = new THREE.QuadMesh(this.createMaterial(false))
        this.inFront = new THREE.QuadMesh(this.createMaterial(true))
        this.applyTweaks()
    }

    createMaterial(seeThrough) {
        const read = (map, pixel) => textureLoad(map, pixel, int(0))
        const { shadow: shadowDepth, outline, light, bands, edgeWidth, edgeHeight, edgeLine, edgeShade } = this.settings

        /* The 4x4 Bayer pattern: which of two neighbouring shades this pixel rounds to */
        const bayer = Fn(([pixel]) => {
            let sum = float(.5)
            for (let i = 0; i < 2; i++) {
                const x = float(pixel.x.shiftRight(i).bitAnd(1)), y = float(pixel.y.shiftRight(i).bitAnd(1))
                sum = sum.add(x.sub(y).abs().mul(2 ** (3 - 2 * i))).add(y.mul(2 ** (2 - 2 * i)))
            }
            return sum.div(16)
        })

        const material = new THREE.NodeMaterial()
        material.depthTest = material.depthWrite = false
        material.blending = THREE.NoBlending
        material.fragmentNode = Fn(() => {
            const pixel = ivec2(floor(screenCoordinate)).toVar()
            const last = ivec2(this.size).sub(1).toVar()
            const inside = p => max(min(p, last), ivec2(0))
            const height = p => read(this.target.depthTexture, p).r.sub(.5).mul(-2000)          // depth back to z

            const here = read(this.target.texture, pixel).toVar()
            const ramp = int(floor(here.g.mul(255).add(.5))).toVar()
            const z = height(pixel).toVar()

            // A plant: anything nearer to its upper left casts a shadow on it
            let shadow = float(0)
            for (let k = 1; k < 4; k++) {
                const above = height(inside(pixel.sub(k))).sub(z).toVar()
                shadow = shadow.add(smoothstep(1.5, 9, above).mul(smoothstep(90, 200, above).mul(-.5).add(1)))
            }
            // and a soft outline where it meets the open sky, on the side away from the light
            const open = offset => select(read(this.target.texture, inside(pixel.add(offset))).g.lessThan(.001), 1, 0)
            const rim = max(open(ivec2(1, 0)), open(ivec2(0, 1)))
            const plant = here.r.sub(shadow.mul(shadowDepth)).sub(float(rim).mul(outline)).add(light)
            const shadeOf = tone => int(clamp(floor(clamp(tone, 0, 1).mul(3).add(bayer(pixel))), 0, 3))

            if (seeThrough) {
                // Nothing here: show the page. But where a vine passes over a card, drop a dotted shadow on it.
                const onCard = z.greaterThan(-500).and(shadow.greaterThan(.4)).and(bayer(pixel).lessThan(.5))
                const colour = read(this.palette, ivec2(shadeOf(plant), ramp)).rgb
                return select(ramp.notEqual(0), vec4(colour, 1), select(onCard, this.cardShadow, vec4(0)))
            }

            // Which section of the page this is. Its top edge is a row of scallops, like petals.
            const y = screenCoordinate.y
            const scallop = abs(sin(screenCoordinate.x.mul(Math.PI).div(edgeWidth))).mul(edgeHeight)
            const top = float(0).toVar(), bottom = min(this.edges.element(int(0)), this.size.y).toVar()
            const sky = this.skies.element(int(0)).toVar(), line = float(0).toVar(), cast = float(0).toVar()
            for (let i = 0; i < 2; i++) {
                const start = this.edges.element(int(i)), into = y.sub(start.sub(scallop)).toVar(), started = into.greaterThanEqual(0)
                top.assign(select(started, start, top))
                bottom.assign(select(started, min(this.edges.element(int(i + 1)), this.size.y), bottom))
                sky.assign(select(started, this.skies.element(int(i + 1)), sky))
                line.assign(max(line, select(started.and(into.lessThan(edgeLine)), 1, 0)))
                cast.assign(max(cast, select(started, 0, into.div(edgeShade.add(.001)).add(1).clamp(0, 1))))   // its shadow on the section above
            }

            // The sky: a gradient with a few soft bands
            const length = bottom.sub(top)
            const across = screenCoordinate.x.div(this.size.x), up = y.sub(top).div(length).oneMinus()
            const cx = across.mul(this.size.x.div(length)).mul(3), cy = up.mul(3)
            const open_ = up.mul(-.95).add(1.02)
                .add(sin(cx.mul(1.3).add(cy.mul(.8)).add(.6)).mul(.13).mul(bands))
                .add(sin(cx.mul(2.1).sub(cy.mul(2.4))).mul(.09).mul(bands))

            const isSky = ramp.equal(0)
            const row = select(isSky, int(sky), ramp), shade = shadeOf(select(isSky, open_, plant))
            const lined = isSky.and(line.greaterThan(.5)), shaded = isSky.and(cast.mul(.75).greaterThan(bayer(pixel)))
            const colour = select(lined, read(this.palette, ivec2(3, rampIndex('edge', 0))),
                select(shaded, read(this.palette, ivec2(0, rampIndex('edge', 0))), read(this.palette, ivec2(shade, row))))
            return vec4(colour.rgb, 1)
        })()
        return material
    }

    /* sections: from measurePage.js, top to bottom */
    setSections(sections, cell) {
        this.cell = cell
        for (let i = 0; i < 3; i++) {
            this.skies.array[i] = rampIndex(sections[i]?.sky ?? 'sky', 0)
            if (i) this.edges.array[i - 1] = sections[i] ? Math.round(sections[i].top / cell) : FAR
        }
        this.applyTweaks()
    }

    applyTweaks() {
        const { settings, cell = 3 } = this, { picture, edges } = tweaks
        for (const name of ['shadow', 'outline', 'light', 'bands']) settings[name].value = picture[name]
        settings.edgeWidth.value = edges.width / cell
        settings.edgeHeight.value = edges.height / cell
        settings.edgeLine.value = edges.line
        settings.edgeShade.value = edges.shade
        this.paint()
    }

    setLook(look) {
        this.look = look
        this.paint()
    }

    /* Plants only know the number of their colour, so changing every colour is just swapping this tiny picture */
    paint() {
        const { near, middle, far } = tweaks.picture, { night, muted } = this.look
        this.palette.image.data.set(palettePixels({ fades: [near, middle, far], night, muted }).data)
        this.palette.needsUpdate = true
        const strength = .28 + .32 * night                             // a dark card needs a darker shadow to show
        this.cardShadow.value.set(.2, .19, .29, 1).multiplyScalar(strength)
        if (night) this.cardShadow.value.lerp(new THREE.Vector4(.03, .03, .07, .6), night)
    }

    resize(columns, rows) {
        this.target.setSize(columns, rows)
        this.size.value.set(columns, rows)
    }

    render(scene, camera, quad = this.behind) {
        this.renderer.setRenderTarget(this.target)
        this.renderer.render(scene, camera)
        this.renderer.setRenderTarget(null)
        quad.render(this.renderer)
    }
}
