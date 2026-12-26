import Experience from '../../Experience.js'
import CardMask from './CardMask.js'
import PetalMaterial from '../../shaders/PetalMaterial.js'
import StemMaterial from '../../shaders/StemMaterial.js'
import Sway, { CLOCK, MOST_CLOCKS } from '../../shaders/Sway.js'
import { clamp } from '../../utils/math.js'
import { measurePage, measureTyped } from '../../../site/measurePage.js'
import Planter, { PETAL_STRIDE, STEM_STRIDE } from './Planter.js'
import Planting from './Planting.js'
import Springs from './Springs.js'
import { ROLE_TIME, createPlan, createRegions } from './plan.js'
import { FOLDERS, changedTweaks, defaultsOf, tweaks } from './settings.js'

const { hypot, min, max, random, floor } = Math
const KEEP = null                                   // put a garden's number here to always grow that one
const newSeed = () => KEEP ?? floor(random() * 1e6)
const between = ([a, b]) => a + (b - a) * random()

export default class Garden {
    constructor() {
        this.experience = new Experience()
        this.sizes = this.experience.sizes
        this.time = this.experience.time
        this.input = this.experience.input
        this.debug = this.experience.debug
        this.renderer = this.experience.renderer
        this.stillness = this.experience.stillness

        this.params = { seed: newSeed() }
        this.clocks = []                            // how far each part has grown: { time, end } in seconds, see Sway.js
        this.leaving = null                         // set while everything un-grows
        this.touch = matchMedia('(hover: none)')
        this.untilNextFall = 7                      // now and then a petal falls by itself
        this.brushed = 0
        this.lastShed = 0

        this.setMeshes()
        this.setCursor()
        this.setDebug()
        this.plant()

        // Replanting is the slow part, so wait until the window stops changing
        this.sizes.on('resize', () => {
            clearTimeout(this.resizing)
            this.resizing = setTimeout(() => this.plant(), 120)
        })
        this.stillness.addEventListener('change', () => { this.renderer.needsRender = true })
    }

    setMeshes() {
        this.springs = new Springs()
        this.sway = new Sway(this.springs.texture)
        const materials = [new PetalMaterial(this.sway), new StemMaterial(this.sway)]

        this.back = new Planting(this.experience.scene, ...materials)
        this.front = new Planting(this.experience.frontScene, ...materials)
        this.mask = new CardMask(this.experience.frontScene)
        this.plantings = [this.front, this.back]
    }

    /* Works out a garden for this seed and window, and sends it to the GPU */
    plant() {
        const { width, height, page, cell, columns, rows } = this.sizes
        this.scale = tweaks.vines.size * clamp(width < 760 ? width / 520 : width < height ? min(width / 680, height / 960) : min(width / 1440, height / 860), .55, 2)

        const { keepClear, cardWords, sections, zones, footer, cards, roles } = measurePage()
        const wasGrowing = this.regions?.map(region => region.growing) ?? []
        this.regions = createRegions({ zones, footer, screen: height })
        this.regions.forEach((region, i) => { region.growing = wasGrowing[i] ?? false })
        this.roles = roles
        this.typedText = null                       // measure again
        this.cards = cards.slice(0, MOST_CLOCKS - this.regions.length - roles.length)

        const plot = { width, height: page, scale: this.scale, cell }
        const back = new Planter({ ...plot, keepClear }), front = new Planter({ ...plot, keepClear: cardWords })
        const plan = createPlan({ seed: this.params.seed, width, height: page, screen: height, scale: this.scale, zones, regions: this.regions, cards: this.cards, roles })
        for (const vine of plan) (vine.front ? front : back).addVine(vine)

        this.setClocks([back, front])
        this.back.fill(back, page, height)
        this.front.fill(front, page, height)
        this.mask.fill(this.cards)
        this.renderer.dither.setSections(sections, cell)
        this.springs.resize(width, page)
        this.sway.view.value.set(columns * cell, rows * cell)
        this.renderer.needsRender = true
    }

    replant(seed = newSeed()) {
        this.params.seed = seed
        clearTimeout(this.resizing)
        this.clocks = []                            // grow in again from nothing
        this.regions = null
        this.leaving = null
        this.plant()
        this.showSeed?.()
    }

    /* The way it grew, backwards: last petals first, then the stems pull back out of the window. Resolves when it's all gone. */
    leave(seconds) {
        if (this.stillness.matches || !this.experience.running) return
        this.breeze()
        return new Promise(done => { this.leaving = { seconds, done } })
    }

    /* Finds when each part has finished growing. Parts that were already growing carry on. */
    setClocks(planters) {
        const old = this.clocks
        this.clocks = Array.from({ length: this.regions.length + this.cards.length + this.roles.length }, (_, i) => ({ time: old[i]?.time ?? 0, end: 0 }))
        const read = (list, first, stride) => {
            for (let i = first; i < list.length; i += stride) {
                const clock = this.clocks[floor(list[i] / CLOCK)]
                clock.end = max(clock.end, list[i] % CLOCK + tweaks.timing.open)
            }
        }
        for (const { petals, stems } of planters) {
            read(petals, 3, PETAL_STRIDE)
            read(stems, 7, STEM_STRIDE)
        }
    }

    isGrown(plant) {
        const clock = this.clocks[floor(plant.birth / CLOCK)]
        return clock.time > plant.birth % CLOCK + tweaks.timing.open
    }

    breeze() {
        if (!this.stillness.matches) this.springs.breeze(tweaks.wind.gust)
    }

    setCursor() {
        const cursor = tweaks.cursor
        this.input.on('move', ({ x, y, dx, dy, seconds }) => {
            if (this.stillness.matches) return
            const distance = hypot(dx, dy), push = min(1, 60 / (distance || 1)) * 2.6 * cursor.movement   // a fast flick counts as at most 60px
            this.springs.push(x, y, dx * push, dy * push, 78 * this.scale * cursor.reach)

            const [plant, planting] = this.findPlant(x, y)
            if (!plant) return
            this.brushed += distance * cursor.petals
            const now = this.time.elapsed
            if (now - this.lastShed > 380 / max(1, cursor.petals) && this.brushed > (plant.leaf ? 240 : 150)) {
                if (planting.falling.drop(plant, dx / seconds, dy / seconds, this.springs.at(plant.x, plant.y))) this.lastShed = now
                this.brushed = 0
            }
        })

        this.input.on('down', ({ x, y, target }) => {
            if (this.stillness.matches || target.closest?.('a, button, .tweaks')) return
            this.springs.push(x, y, 0, 70 * cursor.movement, 70 * this.scale * cursor.reach)
            const [plant, planting] = this.findPlant(x, y)
            if (plant && cursor.petals) planting.falling.drop(plant, 0, 0, this.springs.at(plant.x, plant.y))
        })
    }

    /* The nearest flower under the cursor, or else a leaf, and which planting it's in */
    findPlant(x, y) {
        if (!this.leaving) for (const planting of this.plantings) {
            let best = null
            for (const b of planting.blooms) if (b.layer < 2 && hypot(b.x - x, b.y - y) < b.R * 1.05 && (!best || b.z > best.z) && this.isGrown(b)) best = b
            best ??= planting.leaves.find(l => !l.lost && hypot(l.x - x, l.y - y) < l.R && this.isGrown(l))
            if (best) return [best, planting]
        }
        return []
    }

    setDebug() {
        if (!this.debug.active) return
        const { ui } = this.debug

        const shown = { ...this.params }            // separate, so dragging the slider doesn't replant at every step
        const seed = ui.addBinding(shown, 'seed', { label: 'Garden number', min: 0, max: 999999, step: 1, format: v => v.toFixed(0) })
            .on('change', event => { if (event.last && shown.seed !== this.params.seed) this.replant(shown.seed) })
        ui.addButton({ title: 'Grow another' }).on('click', () => {
            shown.seed = newSeed()
            seed.refresh()                          // triggers the change above
        })
        this.showSeed = () => {                     // changing page grows a new garden: show its number
            shown.seed = this.params.seed
            seed.refresh()
        }

        // Every number in settings.js. Dragging sends many changes, so replant at most every .12 seconds.
        const folders = Object.entries(FOLDERS).map(([name, folder]) => this.debug.addSliders(name, folder, tweaks[name], defaultsOf(name), () => {
            this.applyTweaks()
            if (folder.replant) this.replanting ??= setTimeout(() => {
                this.replanting = null
                if (!this.leaving) this.plant()
            }, 120)
        }))

        const copyButton = ui.addButton({ title: 'Copy my changes' })
        copyButton.on('click', async () => {
            const text = JSON.stringify(changedTweaks(), null, 2)
            console.log(text)                       // in case the browser refuses the clipboard
            copyButton.title = await navigator.clipboard?.writeText(text).then(() => 'Copied', () => 'See the console') ?? 'See the console'
            setTimeout(() => { copyButton.title = 'Copy my changes' }, 1500)
        })
        ui.addButton({ title: 'Reset all garden values' }).on('click', () => folders.forEach(folder => folder.reset()))
        this.applyTweaks()                          // values remembered from last time
    }

    /* For the numbers that live in shaders or in the pixel grid */
    applyTweaks() {
        this.sway.open.value = tweaks.timing.open
        this.renderer.dither.applyTweaks()
        this.sizes.refresh()
        this.renderer.needsRender = true
    }

    /* Should this part be growing right now? */
    wants(index) {
        const region = this.regions[index]
        if (region) {
            const inSight = min(region.bottom, scrollY + innerHeight) - max(region.top, scrollY)
            const needed = tweaks.growth.inSight * min(region.bottom - region.top, innerHeight)
            // It leaves later than it comes, so a tiny scroll back and forth doesn't make it flicker
            return region.growing = inSight > needed * (region.growing ? .5 : 1)
        }
        const { element, box } = this.cards[index - this.regions.length]
        if (!this.touch.matches) return element.matches(':hover')
        const middle = (box[1] + box[3]) / 2 - scrollY                 // no hover on phones: grow while it's in the middle of the screen
        return middle > innerHeight * .2 && middle < innerHeight * .8
    }

    /* How much of each line of the title is typed right now: 0 to 1 */
    measureRoles() {
        const text = document.querySelector('.typed')?.textContent ?? document.querySelector('.title').textContent
        if (text === this.typedText) return         // measuring makes the browser lay out the page, so only when it changed
        this.typedText = text
        const typed = measureTyped()
        this.typedShare = this.roles.map(([left, top, right, bottom]) => {
            const ends = typed.filter(b => Math.abs(b[1] - top) < (bottom - top) * .3).map(b => b[2])
            return clamp((max(left, ...ends) - left) / (right - left), 0, 1)
        })
    }

    /* A vine in the title grows as the words are typed and shrinks as they're rubbed out */
    followTyping(clock, share, seconds) {
        const goal = share > .995 ? max(ROLE_TIME, clock.end) : share * ROLE_TIME
        const time = max(0, min(clock.time, clock.end))
        clock.time = goal || time > .05 ? time + (goal - time) * (1 - Math.exp(-seconds * tweaks.title.follow)) : -.01
    }

    /* Moves every clock forward, or backward for what should go */
    grow(seconds, still) {
        const values = this.sway.clocks.array, { speed, unwind, cardSpeed, cardUnwind } = tweaks.growth
        const firstRole = this.regions.length + this.cards.length
        if (this.roles.length) this.measureRoles()
        this.clocks.forEach((clock, i) => {
            const role = i >= firstRole, card = !role && i >= this.regions.length, wanted = !role && this.wants(i)
            // The title is in the first section, so its vines go when that does
            if (role && !this.leaving) this.followTyping(clock, this.regions[0].growing ? this.typedShare[i - firstRole] : 0, still ? 1e3 : seconds)
            else if (still) clock.time = !card || wanted ? 60 : -.01
            else if (wanted && !this.leaving) clock.time = max(0, clock.time) + seconds * (card ? cardSpeed : speed)
            else {
                // Backwards. Dividing by the time it should take makes big and small parts finish together.
                // It may have been fully grown for minutes, so start from the moment it was done.
                const duration = this.leaving?.seconds ?? (card ? cardUnwind : unwind)
                clock.time = min(clock.time, clock.end) - max(1, clock.end) / duration * seconds
            }
            clock.time = max(-.01, clock.time)                         // just under 0, so not even the first dot is left

            if (still && values[i] !== clock.time) this.renderer.needsRender = true
            values[i] = clock.time
        })

        // The picture in front of the page is only drawn when there's something in it
        this.renderer.showFront = this.front.falling.loose.length > 0 || this.clocks.some((clock, i) => i >= this.regions.length && i < firstRole && clock.time > 0)

        if (!this.leaving) return
        for (const { falling } of this.plantings) falling.fade = max(0, falling.fade - seconds * 3)
        if (this.clocks.every(clock => clock.time < 0)) this.leaving.done()
    }

    update() {
        const still = this.stillness.matches
        const real = min(.3, this.time.delta * .001), seconds = min(.05, real)   // after a hiccup, don't fling everything

        this.sway.wind.value = still ? 0 : tweaks.wind.strength * this.scale
        this.sway.time.value = still ? 60 : this.sway.time.value + real * tweaks.wind.speed
        this.grow(real, still)
        if (still) {
            if (this.renderer.needsRender) this.springs.reset()
            return
        }

        this.springs.update(seconds, tweaks.cursor)
        for (const { falling } of this.plantings) falling.update(seconds)
        this.untilNextFall = min(this.untilNextFall, max(...tweaks.falling.every)) - seconds
        if (this.untilNextFall < 0 && !this.leaving) {
            this.untilNextFall = between(tweaks.falling.every)
            const near = this.back.blooms.filter(b => b.layer === 0 && b.R > 14 && b.y > scrollY && b.y < scrollY + innerHeight && this.isGrown(b))
            const plant = near[floor(random() * near.length)]
            if (plant) this.back.falling.drop(plant, 0, 0, this.springs.at(plant.x, plant.y))
        }
    }
}
