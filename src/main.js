import Experience from './Experience/Experience.js'
import Site from './site/Site.js'

// Two halves: the garden behind (three.js) and the page in front (plain HTML).
// The page never waits for the garden, so the site still reads fine without a GPU.
new Experience(document.querySelector('canvas.webgl'), document.querySelector('canvas.front'))
new Site()
