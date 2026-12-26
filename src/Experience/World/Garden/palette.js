export const PAPER = '#e6e5f2'   // what faraway plants fade into

/* Every colour in four steps, from shadow to light. The dither mixes neighbouring steps. */
export const RAMPS = {
    sky:    ['#d0daef', '#e0e2f3', '#f0e7f0', '#faeee8'],   // must stay first: the dither pass treats 0 as sky
    stem:   ['#6f8a87', '#8ea99c', '#b0c6ae', '#dbe4cb'],
    leaf:   ['#76968f', '#97b3a3', '#bcd0b6', '#ebf0da'],
    mint:   ['#7f9fa3', '#a0bdbb', '#c6dad0', '#eff5ea'],
    pink:   ['#b67c98', '#d79fb2', '#efc8d1', '#fef2ef'],
    peri:   ['#8587bb', '#a7aad4', '#ccd0ea', '#f5f4fa'],
    butter: ['#c9a67a', '#e3c691', '#f5e3b4', '#fefaea'],
    peach:  ['#cb8d82', '#e6b19f', '#f7d4c0', '#fff5ec'],
    cream:  ['#aaa0bf', '#cdc3d6', '#ece4e8', '#fffdf8'],
    lilac:  ['#9a80b6', '#bca4d0', '#dccde8', '#f8f3fb'],
    coral:  ['#c57f84', '#e29f9f', '#f4c6c1', '#fff1ec'],
    gold:   ['#b48858', '#d6ac6e', '#efd294', '#fdf5d6'],
    dusk:   ['#d9cbe6', '#e6d7ec', '#f1e2ee', '#f8ecf0'],   // the sky behind the projects
    dawn:   ['#f3cfcb', '#f8ddcd', '#fbead3', '#fdf5e4'],   // the sky behind the footer
}

const SKIES = ['sky', 'dusk', 'dawn']
const NAMES = Object.keys(RAMPS)
const parse = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))

/* The number a petal carries to say which colour it is, on which layer */
export const rampIndex = (name, layer) => NAMES.indexOf(name) + layer * NAMES.length

/* All of it as pixels: four wide, one row per colour per layer.
   fades: how far the near, middle and far layers wash out into the paper */
export function palettePixels(fades = [0, 0, 0]) {
    const paper = parse(PAPER), pixels = []
    for (const fade of fades) for (const name of NAMES) for (const hex of RAMPS[name]) {
        pixels.push(...parse(hex).map((v, i) => Math.round(v + (paper[i] - v) * (SKIES.includes(name) ? 0 : fade))), 255)
    }
    return { data: new Uint8Array(pixels), width: 4, height: pixels.length / 16 }
}
