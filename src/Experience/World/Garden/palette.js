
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
    edge:   ['#cfd3eb', '#cfd3eb', '#fcfaf7', '#fcfaf7'],   // the line between sections: its shadow, and itself
}

/* The four looks. Each has its own skies and edge (when missing: the ones above), its paper, which faraway plants
   fade into, and its light, which every plant's colour is multiplied by: red, green, blue for each of the four steps.
   At night the shadows lose a lot and the lit side barely anything, so flowers seem to glow a little. */
const DAYLIGHT = Array(4).fill([1, 1, 1])
const LOOKS = {
    day: { paper: '#e6e5f2', light: DAYLIGHT },
    night: {
        paper: '#2b2950', light: [[.44, .4, .58], [.63, .57, .76], [.83, .77, .91], [.98, .94, 1]],
        sky:    ['#1b1d3b', '#232346', '#2e2950', '#3b3059'],
        dusk:   ['#291f45', '#32264e', '#3c2d57', '#463560'],
        dawn:   ['#3a2443', '#462b48', '#53354e', '#614155'],
        edge:   ['#15152c', '#15152c', '#a79cc9', '#a79cc9'],
    },
    mutedDay: {                                             // paper, stone and sand
        paper: '#eceae6', light: DAYLIGHT,
        sky:    ['#dfddd8', '#e9e7e3', '#f2f0ed', '#f9f8f5'],
        dusk:   ['#cfd0d0', '#dadbda', '#e5e5e3', '#efeeec'],
        dawn:   ['#d8d0c6', '#e3dcd3', '#ede8e0', '#f6f3ed'],
        edge:   ['#c3c0ba', '#c3c0ba', '#fefdfb', '#fefdfb'],
    },
    mutedNight: {                                           // charcoal, with a little warmth toward the footer
        paper: '#232323', light: [[.5, .49, .5], [.69, .68, .69], [.87, .86, .86], [.99, .98, .97]],
        sky:    ['#151617', '#1b1c1d', '#222324', '#2a2b2b'],
        dusk:   ['#1e1d1c', '#262423', '#2e2c2a', '#373432'],
        dawn:   ['#231e1b', '#2c2622', '#362f2a', '#413832'],
        edge:   ['#0d0d0e', '#0d0d0e', '#8e8a83', '#8e8a83'],
    },
}

const NAMES = Object.keys(RAMPS)
const BACKGROUND = ['sky', 'dusk', 'dawn', 'edge']                // everything else is a plant
const parse = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)

/* The number a petal carries to say which colour it is, on which layer */
export const rampIndex = (name, layer) => NAMES.indexOf(name) + layer * NAMES.length

/* All of it as pixels: four wide, one row per colour per layer.
   fades: how far the near, middle and far layers wash out into the paper
   night, muted: which look. 0 or 1, or in between while it changes */
export function palettePixels({ fades = [0, 0, 0], night = 0, muted = 0 } = {}) {
    const blend = pick => mix(mix(pick(LOOKS.day), pick(LOOKS.night), night), mix(pick(LOOKS.mutedDay), pick(LOOKS.mutedNight), night), muted)
    const paper = blend(look => parse(look.paper)), pixels = []
    for (const fade of fades) for (const name of NAMES) for (let step = 0; step < 4; step++) {
        const background = BACKGROUND.includes(name), colour = parse(RAMPS[name][step])
        const seen = blend(look => background ? parse((look[name] ?? RAMPS[name])[step]) : colour.map((v, i) => v * look.light[step][i]))
        pixels.push(...mix(seen, paper, background ? 0 : fade).map(Math.round), 255)
    }
    return { data: new Uint8Array(pixels), width: 4, height: pixels.length / 16 }
}
