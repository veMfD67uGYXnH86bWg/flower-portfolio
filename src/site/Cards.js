import { PROJECTS } from './projects.js'

/* The project cards. The small vines around them are part of the garden: see Garden.js. */
export default class Cards {
    constructor(element) {
        this.element = element
        this.count = 0
    }

    show(count, language) {
        // Same cards, other language: only change the words, so a card you're hovering doesn't blink
        if (count !== this.count) this.element.replaceChildren(...PROJECTS.slice(0, count).map(createCard))
        this.count = count
        this.element.querySelectorAll('h3').forEach((title, i) => {
            const words = PROJECTS[i].title
            title.textContent = words[language] ?? words
        })
    }
}

function createCard({ image, tags }) {
    const card = document.createElement('article')
    card.className = 'card'

    const picture = document.createElement('img')
    picture.src = `/projects/${image}`
    picture.alt = ''                                  // the title right below already says what it is
    picture.width = 960                               // keeps its room while loading, so nothing jumps
    picture.height = 720

    const list = document.createElement('ul')
    list.append(...tags.map(tag => {
        const item = document.createElement('li')
        item.textContent = tag
        return item
    }))
    card.append(picture, document.createElement('h3'), list)
    return card
}
