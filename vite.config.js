import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import { writeAddress } from './src/site/address.js'
import { LANGUAGES } from './src/site/languages/index.js'

/* It's all one HTML file, and Site.js decides what to show from the address. On the dev server any address gives
   that file. A real host looks for a matching file instead, so put a copy at /resume, /fr, /fr/resume...
   Search engines read the language, title and description before running any script, so each copy gets its own. */
const pageCopies = {
    name: 'page-copies',
    apply: 'build',
    closeBundle() {
        const html = readFileSync('dist/index.html', 'utf8')
        for (const [language, { description, pages }] of Object.entries(LANGUAGES)) {
            for (const page of Object.keys(pages)) {
                const folder = `dist${writeAddress(language, page)}`
                mkdirSync(folder, { recursive: true })
                writeFileSync(`${folder}/index.html`, html
                    .replace(/<html lang="[^"]*"/, `<html lang="${language}"`)
                    .replace(/<title>[^<]*/, `<title>${pages[page].tab}`)
                    .replace(/(<meta name="description" content=")[^"]*/, `$1${description}`))
            }
        }
    },
}

export default defineConfig({
    publicDir: './public/',
    base: '/',                                    // the site must sit at the root of its domain, for /resume to work
    server: { host: true, open: '/#debug' },
    optimizeDeps: { entries: ['index.html'] },    // don't scan the old pages in Versions/
    build: { chunkSizeWarningLimit: 1500 },       // three.js alone is over the default 500 KB
    plugins: [pageCopies],
})
