import Experience from '../Experience/Experience.js'

/* The hover effects are plain CSS; this only sets how long they take. */
export default class Header {
    constructor() {
        this.debug = new Experience().debug

        this.params = { underline: .28, contact: .2 }        // seconds, so lower is faster
        this.defaults = { ...this.params }

        this.setDebug()
        this.apply()
    }

    apply() {
        const { style } = document.documentElement
        style.setProperty('--underline-time', `${this.params.underline}s`)
        style.setProperty('--contact-time', `${this.params.contact}s`)
    }

    setDebug() {
        if (!this.debug.active) return
        this.debug.remember('header', this.params)

        const folder = this.debug.ui.addFolder({ title: 'Header hover (seconds)' })
        folder.addBinding(this.params, 'underline', { label: 'Link underline', min: 0, max: 1.5, step: .01 })
        folder.addBinding(this.params, 'contact', { label: 'Contact button', min: 0, max: 1.5, step: .01 })
        folder.addButton({ title: 'Reset' }).on('click', () => {
            Object.assign(this.params, this.defaults)
            folder.refresh()
            this.apply()
            this.debug.save()
        })
        folder.on('change', () => this.apply())
    }
}
