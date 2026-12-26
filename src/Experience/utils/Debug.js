import { Pane } from 'tweakpane'
import Stats from 'stats-gl'

const STORAGE = 'garden-tweaks'

/* The tweak panel and frame counter, only when the address ends in #debug. */
export default class Debug {
    constructor() {
        this.active = location.hash === '#debug'
        this.remembered = {}
        if (!this.active) return

        this.ui = new Pane({ title: 'Tweaks', expanded: innerWidth > 760 })
        this.ui.element.parentElement.classList.add('tweaks')
        this.ui.on('change', () => this.save())
        try { this.saved = JSON.parse(localStorage.getItem(STORAGE)) } catch { /* storage can be blocked */ }
    }

    /* Keeps a params object between reloads, in this browser only and only in debug mode.
       Without #debug you see the values written in the code, exactly like a visitor. */
    remember(name, params) {
        if (!this.active) return
        const saved = this.saved?.[name], shape = value => [value].flat().map(v => typeof v).join()
        for (const key in params) if (shape(saved?.[key]) === shape(params[key])) params[key] = saved[key]
        this.remembered[name] = params
    }

    save() {
        try { localStorage.setItem(STORAGE, JSON.stringify(this.remembered)) } catch { /* storage can be blocked */ }
    }

    /* A closed folder with a slider per number, described like in settings.js */
    addSliders(name, { title, values }, params, defaults, onChange) {
        this.remember(name, params)
        const folder = this.ui.addFolder({ title, expanded: false })
        for (const [key, [value, min, max, step, label]] of Object.entries(values)) {
            const decimals = (String(step).split('.')[1] ?? '').length, options = { min, max, step, format: v => v.toFixed(decimals) }
            if (!Array.isArray(value)) folder.addBinding(params, key, { label, ...options })
            else ['least', 'most'].forEach((end, i) => folder.addBinding(params[key], i, { label: `${label}, ${end}`, ...options }))
        }
        const reset = () => {
            for (const key in params) {
                if (Array.isArray(params[key])) params[key].splice(0, 2, ...defaults[key])   // the sliders hold on to this very list
                else params[key] = defaults[key]
            }
            folder.refresh()
            onChange()
            this.save()
        }
        folder.on('change', onChange)
        folder.addButton({ title: 'Reset' }).on('click', reset)
        return { folder, reset }
    }

    async watch(renderer) {
        if (!this.active) return
        this.stats = new Stats({ trackGPU: false })
        this.stats.dom.style.cssText += ';position:fixed;top:auto;bottom:16px;left:16px;z-index:3'
        document.body.append(this.stats.dom)
        await this.stats.init(renderer)
    }

    update() {
        this.stats?.update()
    }
}
