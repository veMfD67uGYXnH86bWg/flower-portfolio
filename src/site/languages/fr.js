/* ---------- tous les mots du site, en français (le CV est dans resume.fr.html) ---------- */

const HELLO = 'Bonjour, je suis Nathan,'

// Provisoire, tapé l'un après l'autre. Autant de lignes qu'on veut.
const ROLES = ['je fais du design', 'je crée des sites', 'je dessine', 'je prends des photos', 'je raconte des histoires']

export default {
    name: 'Français',
    description: 'Portfolio de Nathan.',
    contact: 'Contact',
    recentProjects: 'Projets récents',
    seeMore: 'Voir plus',
    resumePdf: { button: 'Télécharger le PDF', file: '/resume.pdf', saveAs: 'Nathan-CV.pdf' },
    footer: { title: 'Contact', note: 'Écrivez-moi, ou retrouvez-moi ailleurs.' },
    menuLabel: 'Principal',
    languageLabel: 'Langue',
    darkMode: 'Mode sombre',
    mutedColours: 'Couleurs sobres',

    pages: {
        home:     { link: 'Accueil', tab: 'Nathan, portfolio', title: ROLES.map(role => `${HELLO}\n${role}`), cards: 'recent' },
        projects: { link: 'Projets', tab: 'Projets · Nathan', title: 'Projets', cards: 'all' },
        resume:   { link: 'CV', tab: 'CV · Nathan', sheet: true },
    },
}
