import { DEFAULT, LANGUAGES } from './languages/index.js'

const STORAGE = 'language'

/* '/fr/resume' -> { language: 'fr', page: 'resume', explicit: true }
   explicit: the address itself names the language. Unknown pages are home. */
export function readAddress(path) {
    const parts = path.replace(/index\.html$/, '').split('/').filter(Boolean)
    const explicit = Object.hasOwn(LANGUAGES, parts[0] ?? '')
    const language = explicit ? parts.shift() : DEFAULT
    const page = Object.hasOwn(LANGUAGES[language].pages, parts[0] ?? '') ? parts[0] : 'home'
    return { language, page, explicit }
}

/* The other way round */
export function writeAddress(language, page) {
    return '/' + [language === DEFAULT ? '' : language, page === 'home' ? '' : page].filter(Boolean).join('/')
}

/* The language for a visitor whose address doesn't name one: what they picked last time,
   or else the first language in their browser's settings that we have. */
export function preferredLanguage() {
    let saved = null
    try { saved = localStorage.getItem(STORAGE) } catch { /* storage can be blocked */ }
    if (Object.hasOwn(LANGUAGES, saved ?? '')) return saved
    const wanted = (navigator.languages ?? []).map(code => code.toLowerCase().split('-')[0])   // fr-CA -> fr
    return wanted.find(code => Object.hasOwn(LANGUAGES, code)) ?? DEFAULT
}

export function rememberLanguage(language) {
    try { localStorage.setItem(STORAGE, language) } catch { /* storage can be blocked */ }
}
