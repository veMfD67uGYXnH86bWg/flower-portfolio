import EventEmitter from './EventEmitter.js'
import { tweaks } from '../World/Garden/settings.js'

/* The window and page size, and the coarse pixel grid the garden is drawn on. Emits 'resize'. */
export default class Sizes extends EventEmitter {
    constructor() {
        super()
        // Phones hide their address bar as you scroll, which changes innerHeight all the time.
        // The CSS unit svh doesn't move, so measure something that is 100svh tall.
        this.ruler = document.createElement('div')
        this.ruler.style.cssText = 'position:absolute;top:0;visibility:hidden;width:0;height:100svh'
        document.body.append(this.ruler)

        this.measure()
        addEventListener('resize', () => this.refresh())
        new ResizeObserver(() => this.refresh()).observe(document.body)   // the page got longer or shorter
    }

    /* Measures again, and only says so if something changed */
    refresh() {
        const { width, page, height, cell } = this
        this.measure()
        if (width !== this.width || page !== this.page || height !== this.height || cell !== this.cell) this.trigger('resize')
    }

    measure() {
        this.width = innerWidth
        this.height = this.ruler.offsetHeight || innerHeight      // one screen
        this.page = Math.max(this.height, document.body.offsetHeight)   // the whole page

        // One cell is one dither dot. It must be a whole number of physical pixels, or some dots come out fatter.
        const ratio = devicePixelRatio || 1
        let pixels = Math.max(1, Math.round((this.width < 760 ? 2 : this.width > 2100 ? 4 : 3) * tweaks.picture.dots * ratio))
        while (this.page * ratio / pixels > 8000) pixels++        // GPUs refuse pictures over 8192 tall
        this.cell = pixels / ratio
        this.columns = Math.ceil(this.width / this.cell)
        this.rows = Math.ceil(this.page / this.cell)
        document.documentElement.style.setProperty('--cell', `${this.cell}px`)   // the CSS dither uses it too
    }
}
