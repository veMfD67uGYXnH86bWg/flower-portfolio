import Experience from '../Experience/Experience.js'
import Cards from './Cards.js'
import { preferredLanguage, readAddress, rememberLanguage, writeAddress } from './address.js'
import Dissolve from './Dissolve.js'
import Header from './Header.js'
import { LANGUAGES } from './languages/index.js'
import resumes from './languages/resumes.js'
import { PROJECTS } from './projects.js'
import Theme from './Theme.js'
import Typewriter from './Typewriter.js'

/* The page in front of the garden: which text is showing, in which language, and moving between pages.

   Changing page never really loads a new one. That would throw the garden away and start from a blank screen.
   Instead we change the address ourselves (history.pushState), animate, and swap the words. */
export default class Site {
    constructor() {
        this.experience = new Experience()
        this.debug = this.experience.debug
        this.title = document.querySelector('.title')
        this.note = document.querySelector('.note')
        this.sheet = document.querySelector('.sheet')
        this.download = document.querySelector('.download')
        this.projects = document.querySelector('.projects')
        this.projectsTitle = document.querySelector('.projects h2')
        this.more = document.querySelector('.more')
        this.footer = document.querySelector('footer')
        this.links = document.querySelectorAll('nav a')
        this.menu = document.querySelector('nav')
        this.contact = document.querySelector('.contact')
        this.languages = document.querySelector('.languages')

        this.params = { leave: 1.3, dissolve: .45, fade: .25 }   // seconds: old flowers going, text dissolving, day to night
        this.defaults = { ...this.params }

        this.header = new Header()
        this.theme = new Theme()
        this.typewriter = new Typewriter(this.title)
        this.cards = new Cards(document.querySelector('.cards'))
        this.dissolve = new Dissolve(document.querySelector('.page'))
        this.setLanguages()
        this.setDebug()
        this.theme.setTime(this.params.fade)

        // First visit to an address without a language: switch to the visitor's own
        const { page, explicit } = readAddress(location.pathname)
        if (!explicit) history.replaceState(null, '', writeAddress(preferredLanguage(), page) + location.hash)

        this.markLinks()
        this.show()
        this.setNavigation()
    }

    /* What the address bar asks for. What's on screen is this.shown: they differ during a transition. */
    get wanted() {
        const { language, page } = readAddress(location.pathname)
        return { language, page, address: writeAddress(language, page) }
    }

    /* The EN / FR switch. They're real links, so they can also be opened in a new tab or found by search engines. */
    setLanguages() {
        for (const code of Object.keys(LANGUAGES)) {
            const link = document.createElement('a')
            link.textContent = code.toUpperCase()
            link.lang = link.hreflang = code
            link.ariaLabel = LANGUAGES[code].name
            link.dataset.language = code
            this.languages.append(link)
        }
    }

    setNavigation() {
        history.scrollRestoration = 'manual'          // we decide where a page starts

        document.addEventListener('click', event => {
            const link = event.target.closest?.('a')
            const special = event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey   // new tab, download...
            if (!link || special || event.defaultPrevented || link.origin !== location.origin || link.target || link.hasAttribute('download')) return
            event.preventDefault()
            if (link.dataset.language) rememberLanguage(link.dataset.language)   // an actual choice beats the browser's settings
            const { language, page } = readAddress(link.pathname), address = writeAddress(language, page)
            if (address === this.wanted.address) return
            history.pushState(null, '', address + location.hash)         // keeps #debug
            this.turn()
        })
        addEventListener('popstate', () => this.turn())                  // the back and forward buttons
    }

    /* Underlines the current page and language, and points every link at the right place */
    markLinks() {
        const { language, page } = this.wanted
        const mark = (link, current) => current ? link.setAttribute('aria-current', 'true') : link.removeAttribute('aria-current')
        for (const link of this.links) {
            link.href = writeAddress(language, link.dataset.page)
            mark(link, link.dataset.page === page)
        }
        for (const link of this.languages.children) {
            link.href = writeAddress(link.dataset.language, page)        // the same page in the other language
            mark(link, link.dataset.language === language)
        }
        document.querySelector('.name').href = writeAddress(language, 'home')
        this.more.href = writeAddress(language, 'projects')
    }

    /* Puts the wanted page on screen. translating: it's the page already there, just in another language. */
    show(translating = false) {
        const { language, page } = this.shown = this.wanted
        const words = LANGUAGES[language], { tab, title = '', note = '', sheet = false, cards } = words.pages[page]
        document.title = tab
        document.documentElement.lang = language
        document.documentElement.dataset.page = page                     // for style.css

        for (const link of this.links) link.textContent = words.pages[link.dataset.page].link
        this.contact.textContent = words.contact
        this.menu.ariaLabel = words.menuLabel
        this.languages.ariaLabel = words.languageLabel
        this.theme.setWords(words)
        this.sheet.innerHTML = resumes[language]
        this.title.hidden = sheet
        this.sheet.hidden = this.download.hidden = !sheet
        this.download.textContent = words.resumePdf.button
        this.download.href = words.resumePdf.file
        this.download.download = words.resumePdf.saveAs

        if (Array.isArray(title)) translating ? this.typewriter.translate(title) : this.typewriter.start(title)
        else {
            this.typewriter.stop()
            this.title.textContent = title
        }
        this.note.textContent = note

        this.projects.hidden = !cards
        this.projectsTitle.hidden = this.more.hidden = cards !== 'recent'   // the projects page has its own title
        this.projectsTitle.textContent = words.recentProjects
        this.more.textContent = words.seeMore
        this.cards.show(cards === 'all' ? PROJECTS.length : cards ? 3 : 0, language)

        this.footer.hidden = sheet                                       // the resume stands on its own
        this.footer.querySelector('h2').textContent = words.footer.title
        this.footer.querySelector('.footer-note').textContent = words.footer.note
        if (!translating) scrollTo(0, 0)
    }

    /* Text dissolves and flowers shrink back, together. Then new words, and a new garden grows around them. */
    async turn() {
        this.markLinks()
        if (this.turning || this.wanted.address === this.shown.address) return             // already leaving: it ends up on the latest page
        if (this.wanted.page === this.shown.page) return this.show(true)   // only the language changed: leave the garden alone
        this.turning = true

        const still = this.experience.stillness.matches, seconds = still ? 0 : this.params.dissolve
        await Promise.all([
            this.dissolve.out(seconds),
            this.experience.world.garden?.leave(this.params.leave),
        ])

        this.show()
        this.experience.sizes.refresh()               // the new page has another height, and the garden covers all of it
        this.experience.world.garden?.replant()       // after show(), because it grows around the new words
        this.turning = false
        this.dissolve.in(seconds)
    }

    setDebug() {
        if (!this.debug.active) return
        this.debug.remember('pages', this.params)

        const folder = this.debug.ui.addFolder({ title: 'Page change (seconds)' })
        folder.addBinding(this.params, 'leave', { label: 'Flowers leave', min: .2, max: 4, step: .05 })
        folder.addBinding(this.params, 'dissolve', { label: 'Text dissolve', min: 0, max: 2, step: .05 })
        folder.addBinding(this.params, 'fade', { label: 'Theme fade', min: 0, max: 4, step: .05 })
        folder.on('change', () => this.theme.setTime(this.params.fade))
        folder.addButton({ title: 'Reset' }).on('click', () => {
            Object.assign(this.params, this.defaults)
            folder.refresh()
            this.theme.setTime(this.params.fade)
            this.debug.save()
        })
    }
}
