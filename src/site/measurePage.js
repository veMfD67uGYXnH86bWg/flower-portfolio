import { LANGUAGES } from './languages/index.js'

/* Tells the garden how the page is laid out. Boxes are [left, top, right, bottom] in pixels from the top of the page.
   keepClear: words, so no flowers here
   cardWords: the words on the project cards, for the vines in front of those
   sections: the parts of the page that look separate, and which sky (see palette.js) is behind each
   zones: the same without the footer, for the background vines. words: the content they should stay out of
   footer: where the big flowers grow
   cards: the project cards, which get their own small vines
   roles: the lines of the title that get typed again and again, as long as they ever get. They get vines too */
export function measurePage() {
    const { page } = document.documentElement.dataset         // Site.js sets it
    const versions = Object.values(LANGUAGES).map(({ pages }) => pages[page])
    const keepClear = []

    for (const link of document.querySelectorAll('nav a, .name, .languages a, .switch')) {
        const [left, , right, bottom] = boxOf(link)
        keepClear.push([left - 8, -200, right + 8, bottom + 2])
    }

    // The title is measured in every language, so flowers still fit when it's switched
    const measured = versions[0].title ? measureTitle(versions.flatMap(({ title }) => title)) : { boxes: [], roles: [] }
    const title = measured.boxes.map(([left, top, right, bottom]) => [left - 6, top + (bottom - top) * .1, right + 10, bottom - (bottom - top) * .05])
    const words = [...title, ...boxesOf('.note:not(:empty), .projects h2, .more, .download')]
    keepClear.push(...words)

    // Cards, the resume and the contact card are solid: they cover what's behind, so flowers may slip under them
    const solid = boxesOf('.card, .sheet')

    // The projects page has its title and its cards in one section, the home page gives each its own
    const [hero, projects] = ['.hero', '.projects'].map(selector => boxesOf(selector)[0])
    const [footerBox] = boxesOf('footer'), pageBottom = Math.max(innerHeight, document.body.offsetHeight)
    const parts = page === 'home' ? [[0, hero[3], 'sky'], [hero[3], projects[3], 'dusk']] : [[0, footerBox?.[1] ?? pageBottom, 'sky']]
    const zones = parts.map(([top, bottom, sky]) => {
        const inside = [...words, ...solid].filter(b => b[1] >= top - 1 && b[3] <= bottom + 1)
        return { top, bottom, sky, words: inside.length ? around(inside) : null }
    })
    const footer = { top: footerBox?.[1] ?? pageBottom - innerHeight * .5, bottom: pageBottom, sky: 'dawn' }

    const cards = [...document.querySelectorAll('.card')].filter(isShown).map(element => ({ element, box: boxOf(element) }))
    return { keepClear, cardWords: boxesOf('.card h3, .card li'), sections: footerBox ? [...zones, footer] : zones, zones, footer, cards, roles: measured.roles }
}

const toPage = b => [b.left, b.top + scrollY, b.right, b.bottom + scrollY]
const boxOf = element => toPage(element.getBoundingClientRect())
const isShown = element => !element.closest('[hidden]')
const boxesOf = selector => [...document.querySelectorAll(selector)].filter(isShown).map(boxOf)
const around = boxes => boxes.reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])])

/* Every line the typewriter will show, not just the one on screen now: tried out in an invisible copy of the title */
function measureTitle(lines) {
    const title = document.querySelector('.title'), hero = title.parentElement
    const probe = title.cloneNode(), range = document.createRange()
    const { paddingLeft, paddingRight, paddingTop } = getComputedStyle(hero)
    const width = hero.getBoundingClientRect().width - parseFloat(paddingLeft) - parseFloat(paddingRight)
    probe.style.cssText = `position:absolute;visibility:hidden;top:${paddingTop};left:${paddingLeft};max-width:${width}px`
    hero.append(probe)
    const boxes = [], roles = []
    for (const line of lines) {
        probe.textContent = line
        range.selectNodeContents(probe)
        boxes.push(...rectsOf(range))
        if (!line.includes('\n')) continue

        // The part after the line break. Languages and window sizes can put it at different heights: one box per height
        range.setStart(probe.firstChild, line.indexOf('\n') + 1)
        for (const box of rectsOf(range)) {
            const same = roles.find(role => Math.abs(role[1] - box[1]) < (box[3] - box[1]) * .3)
            if (same) same.splice(0, 4, ...around([same, box]))
            else roles.push(box)
        }
    }
    probe.remove()
    return { boxes, roles }
}

const rectsOf = range => [...range.getClientRects()].filter(b => b.width > 1).map(toPage)

/* The part of the role that's on screen right now, while it's being typed */
export function measureTyped() {
    const text = (document.querySelector('.typed') ?? document.querySelector('.title')).firstChild
    const start = (text?.data ?? '').indexOf('\n') + 1
    if (!start) return []
    const range = document.createRange()
    range.setStart(text, start)
    range.setEnd(text, text.length)
    return rectsOf(range)
}
