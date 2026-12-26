import Experience from '../Experience/Experience.js'

/* The two switches in the header: dark or light, muted or full of colour. They combine into four looks.
   A small script in index.html already chose before the page was drawn, so it never flashes the wrong one.
   style.css has the page's colours for each look, palette.js the garden's. */
export default class Theme {
    constructor() {
        this.root = document.documentElement
        this.renderer = new Experience().renderer
        this.darkButton = document.querySelector('.dark-switch')
        this.mutedButton = document.querySelector('.muted-switch')
        this.dark = this.root.dataset.theme === 'dark'
        this.muted = this.root.hasAttribute('data-muted')
        this.seconds = 0
        this.apply()

        this.darkButton.addEventListener('click', () => {
            this.dark = !this.dark
            this.apply()
            save('theme', this.dark ? 'dark' : 'light')
        })
        this.mutedButton.addEventListener('click', () => {
            this.muted = !this.muted
            this.apply()
            save('muted', this.muted ? 'yes' : 'no')
        })

        // Dark or light follows the computer's own setting, until the visitor picks one here
        matchMedia('(prefers-color-scheme: dark)').addEventListener('change', event => {
            if (saved('theme')) return
            this.dark = event.matches
            this.apply()
        })
    }

    apply() {
        const { root, dark, muted } = this
        root.dataset.theme = dark ? 'dark' : 'light'
        root.toggleAttribute('data-muted', muted)
        this.darkButton.ariaPressed = String(dark)
        this.mutedButton.ariaPressed = String(muted)
        const [day, night] = muted ? ['#e9e7e3', '#151617'] : ['#e3e6f3', '#1b1d3b']
        document.querySelector('meta[name=theme-color]').content = dark ? night : day   // the browser's own bar on phones
        this.renderer.setLook({ night: dark, muted }, this.seconds)
    }

    /* The switches have no text, so this is what screen readers say and what shows when you hover */
    setWords({ darkMode, mutedColours }) {
        this.darkButton.ariaLabel = this.darkButton.title = darkMode
        this.mutedButton.ariaLabel = this.mutedButton.title = mutedColours
    }

    /* How long the fade takes */
    setTime(seconds) {
        this.seconds = seconds
        this.root.style.setProperty('--theme-time', `${seconds}s`)
    }
}

// Storage can be blocked, and then a choice just isn't remembered
function saved(name) {
    try { return localStorage.getItem(name) } catch { return null }
}
function save(name, value) {
    try { localStorage.setItem(name, value) } catch { /* fine */ }
}
