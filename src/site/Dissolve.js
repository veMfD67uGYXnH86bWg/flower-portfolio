const LEVELS = 16
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]   // the order the 16 dots of a 4x4 tile appear in

/* One tile per level, from no dots to all of them. A CSS mask only shows the page where the mask has a dot. */
const MASKS = Array.from({ length: LEVELS + 1 }, (_, level) => {
    const dots = BAYER.map((order, i) => order < level ? `<path d="M${i % 4} ${i >> 2}h1v1h-1z"/>` : '').join('')
    return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4 4" width="4" height="4" shape-rendering="crispEdges">${dots}</svg>`)}")`
})

/* Makes an element appear or vanish through the same dot pattern the garden is drawn with.
   At rest the mask is removed, so the text is perfectly crisp. */
export default class Dissolve {
    constructor(element) {
        this.element = element
        this.level = LEVELS
    }

    out(seconds) { return this.run(0, seconds) }
    in(seconds) { return this.run(LEVELS, seconds) }

    /* Starts from wherever it is, so an interrupted dissolve turns round without a jump */
    run(target, seconds) {
        cancelAnimationFrame(this.frame)
        this.finish?.()
        const from = this.level, start = performance.now()
        return new Promise(resolve => {
            this.finish = resolve
            const step = () => {
                const t = seconds > 0 ? Math.min(1, (performance.now() - start) / (seconds * 1000)) : 1
                this.set(Math.round(from + (target - from) * t))
                if (t < 1) this.frame = requestAnimationFrame(step)
                else resolve()
            }
            step()
        })
    }

    set(level) {
        this.level = level
        const { style } = this.element
        style.visibility = level === 0 ? 'hidden' : ''       // also stops invisible links being clicked
        style.maskImage = level === LEVELS ? '' : MASKS[level]
        style.maskSize = level === LEVELS ? '' : 'calc(4 * var(--cell)) calc(4 * var(--cell))'
    }
}
