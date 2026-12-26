/* ---------- every word on the site, in English (the resume is in resume.en.html) ---------- */

const HELLO = 'Hello, I am Nathan,'

// Placeholders, typed one after the other. Any number works.
const ROLES = ['a designer', 'a developer', 'an illustrator', 'a photographer', 'a storyteller']

export default {
    name: 'English',
    description: 'Portfolio of Nathan.',         // shown by search engines
    contact: 'Contact',
    recentProjects: 'Recent projects',
    seeMore: 'See more',
    resumePdf: { button: 'Download PDF', file: '/resume.pdf', saveAs: 'Nathan-resume.pdf' },   // file: in public/. saveAs: its name once downloaded
    footer: { title: 'Contact', note: 'Write to me, or find me elsewhere.' },
    menuLabel: 'Main',                           // these two are only read aloud by screen readers
    languageLabel: 'Language',
    darkMode: 'Dark mode',
    mutedColours: 'Muted colours',

    /* link: its name in the menu. tab: the browser tab. title: one line, or a list to type in turn.
       note: a line under the title. cards: 'recent' (three) or 'all' projects, from projects.js.
       sheet: show the resume instead of a title. */
    pages: {
        home:     { link: 'Home', tab: 'Nathan, portfolio', title: ROLES.map(role => `${HELLO}\n${role}`), cards: 'recent' },
        projects: { link: 'Projects', tab: 'Projects · Nathan', title: 'Projects', cards: 'all' },
        resume:   { link: 'Resume', tab: 'Resume · Nathan', sheet: true },
    },
}
