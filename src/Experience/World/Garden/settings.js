/* ---------- every number of the garden you can tune ----------
   Each line becomes a slider in the panel (/#debug): name: [value, lowest, highest, step, label]
   A value like [6, 9] is a range: every plant picks its own number in between. It gets two sliders.
   Lengths are in pixels on a 1440 x 860 window, and scale along with bigger and smaller ones.
   replant: the garden has to be planted again to show a change. The others show at once.

   Found values you like? "Copy my changes" in the panel gives you a list to type in here. */
export const FOLDERS = {
    vines: { title: 'All vines', replant: true, values: {
        size:         [1, .4, 2, .01, 'Size of everything'],
        steepness:    [1, 0, 3, .01, 'Rotation steepness'],
        waviness:     [5, 0, 30, .5, 'Waviness'],
        taper:        [.65, 0, .95, .01, 'Thinner at the tip'],
        doubleLeaves: [.4, 0, 1, .01, 'Leaves in pairs'],
        leafTaper:    [.35, 0, 1, .01, 'Smaller tip leaves'],
        stalk:        [[26, 52], 0, 140, 1, 'Flower stalks'],
        tendrilGap:   [190, 30, 800, 5, 'Between tendrils'],
        tendril:      [[60, 100], 10, 250, 1, 'Tendril length'],
        tendrilCurl:  [.011, 0, .03, .0005, 'Tendril curl'],
    } },
    background: { title: 'Background vines', replant: true, values: {
        count:     [[6, 9], 0, 40, 1, 'How many per screen'],
        length:    [[430, 860], 80, 2000, 10, 'Length'],
        rootCurve: [[150, 330], 20, 1200, 5, 'Curve at the root'],     // the radius of the bend: smaller is steeper
        tipCurve:  [[30, 46], 6, 200, 1, 'Curve at the tip'],
        curling:   [[1.5, 2.4], .3, 5, .05, 'Curls early'],
        tilt:      [.95, 0, 1.5, .01, 'Angle off the edge'],
        middle:    [1, 0, 3, .05, 'Avoid the middle'],
        words:     [46, 0, 200, 1, 'Room around words'],
        apart:     [230, 0, 600, 5, 'Space between vines'],
        crowding:  [1.1, .1, 6, .05, 'Allow bad spots'],               // higher fills more gaps, lower leaves them empty
        thickness: [[2.4, 3.4], .5, 12, .1, 'Stem thickness'],
        leaf:      [[36, 50], 5, 120, 1, 'Leaf size'],
        leafGap:   [[28, 36], 8, 150, 1, 'Between leaves'],
        flower:    [1.25, .2, 3, .05, 'Flower size'],
        flowerGap: [[110, 170], 20, 800, 5, 'Between flowers'],
    } },
    footer: { title: 'Footer vines', replant: true, values: {
        count:      [[2, 3], 0, 8, 1, 'How many'],
        height:     [[70, 170], 0, 500, 5, 'Height'],
        pile:       [.55, 0, 2, .05, 'Pile up in places'],
        tipLength:  [[330, 430], 0, 1000, 10, 'Curled tip length'],
        tipCurve:   [40, 6, 200, 1, 'Curve at the tip'],
        bloom:      [[48, 84], 10, 160, 1, 'Big flower size'],
        bloomGap:   [175, 40, 800, 5, 'Between big flowers'],
        bloomLift:  [[4, 40], -40, 160, 1, 'Flowers above stem'],
        thickness:  [[5, 6.8], 1, 16, .1, 'Stem thickness'],
        leaf:       [[52, 64], 5, 140, 1, 'Leaf size'],
        leafGap:    [27, 8, 150, 1, 'Between leaves'],
        flower:     [1, .2, 3, .05, 'Small flower size'],
        flowerGap:  [150, 20, 800, 5, 'Between small flowers'],
        hearts:     [.75, 0, 1, .01, 'Heart-shaped leaves'],
        backHeight: [[.9, 1.15], 0, 3, .05, 'Back row height'],
        backBloom:  [[32, 46], 10, 120, 1, 'Back row flower size'],
        backGap:    [230, 40, 800, 5, 'Between those'],
    } },
    climbers: { title: 'Climbing vines', replant: true, values: {
        count:     [[1, 2], 0, 10, 1, 'How many'],
        length:    [[620, 900], 100, 2000, 10, 'Length'],
        rootCurve: [[420, 900], 50, 2000, 10, 'Curve at the root'],
        tipCurve:  [[34, 48], 6, 200, 1, 'Curve at the tip'],
        curling:   [.8, .3, 5, .05, 'Curls early'],
        thickness: [4, .5, 12, .1, 'Stem thickness'],
        leaf:      [[44, 54], 5, 120, 1, 'Leaf size'],
        leafGap:   [27, 8, 150, 1, 'Between leaves'],
        bloom:     [[28, 44], 10, 120, 1, 'Flower size'],
        bloomGap:  [210, 40, 800, 5, 'Between flowers'],
        flowerGap: [130, 20, 800, 5, 'Between small flowers'],
    } },
    wisteria: { title: 'Wisteria', replant: true, values: {
        chance: [.6, 0, 1, .05, 'How often'],
        count:  [[3, 5], 1, 15, 1, 'Clusters'],
        length: [[90, 215], 30, 500, 5, 'Cluster length'],
        width:  [[.16, .3], .05, 1, .01, 'Share of the width'],
        top:    [[80, 105], 0, 400, 5, 'Distance from the top'],
    } },
    cards: { title: 'Card vines', replant: true, values: {
        count:     [2, 0, 8, 1, 'How many'],
        size:      [.5, .2, 1.5, .01, 'Size'],
        around:    [1, .1, 2, .01, 'How far around'],
        turns:     [150, 40, 600, 5, 'Between windings'],
        width:     [13, 0, 60, 1, 'Winding width'],
        depth:     [60, 0, 150, 1, 'Winding depth'],
        outside:   [3, -40, 60, 1, 'Distance from edge'],
        tipLength: [[150, 260], 0, 900, 10, 'Curled tip length'],
        tipCurve:  [[24, 34], 6, 200, 1, 'Curve at the tip'],
        thickness: [4, .5, 12, .1, 'Stem thickness'],
        leaf:      [[38, 50], 5, 120, 1, 'Leaf size'],
        leafGap:   [25, 8, 150, 1, 'Between leaves'],
        flower:    [1.3, .2, 3, .05, 'Small flower size'],
        flowerGap: [[90, 140], 20, 800, 5, 'Between small flowers'],
        blooms:    [2, 0, 10, 1, 'Big flowers per vine'],
        bloom:     [[36, 50], 10, 120, 1, 'Big flower size'],
    } },
    title: { title: 'Vines in the title', replant: true, values: {
        size:       [.55, .2, 1.5, .01, 'Size'],                      // at the desktop text size; they shrink with the text
        height:     [.66, 0, 1.2, .01, 'Height in the letters'],      // 0 is the top of the line, 1 the bottom
        wave:       [.17, 0, .6, .01, 'Wave height'],                 // in line heights, like the next one
        waveLength: [2.4, .3, 10, .1, 'Wave length'],
        thickness:  [4, .5, 12, .1, 'Stem thickness'],
        leaf:       [[34, 48], 5, 120, 1, 'Leaf size'],
        leafGap:    [34, 8, 150, 1, 'Between leaves'],
        flower:     [1, .2, 3, .05, 'Flower size'],
        flowerGap:  [[170, 260], 20, 800, 5, 'Between flowers'],
        sprigs:     [[4, 6], 0, 20, 1, 'Side shoots'],
        sprig:      [[110, 200], 20, 600, 5, 'Side shoot length'],
        follow:     [7, 1, 30, .5, 'Keeps up with typing'],
    } },
    petals: { title: 'Petals and leaves', replant: true, values: {
        length:     [1, .3, 2, .01, 'Petal length'],
        width:      [1, .3, 2, .01, 'Petal width'],
        curl:       [1, -1, 3, .05, 'Petal curl'],
        cup:        [1, -1, 3, .05, 'Petal cup'],
        ruffle:     [1, 0, 6, .05, 'Petal ruffle'],
        leafLength: [1, .3, 2, .01, 'Leaf length'],
        leafWidth:  [1, .3, 2, .01, 'Leaf width'],
        leafCurl:   [1, -1, 3, .05, 'Leaf curl'],
    } },
    growth: { title: 'Growing and unwinding', values: {
        speed:       [1, .1, 6, .05, 'Growing speed'],
        unwind:      [1.3, .1, 6, .05, 'Unwinding (seconds)'],
        inSight:     [.25, .01, 1, .01, 'Part in sight to grow'],
        cardSpeed:   [1.8, .1, 6, .05, 'Card growing speed'],
        cardUnwind:  [1, .1, 6, .05, 'Card unwinding (seconds)'],
    } },
    timing: { title: 'Growing order (seconds)', replant: true, values: {
        open:       [.9, .1, 4, .05, 'A petal opens'],
        background: [1.7, .1, 8, .05, 'Background vines'],
        stagger:    [.4, 0, 4, .05, 'Not all at once'],
        footer:     [2, .1, 8, .05, 'Footer vines'],
        footerWait: [.4, 0, 4, .05, 'Footer waits'],
        cards:      [1.3, .1, 8, .05, 'Card vines'],
    } },
    wind: { title: 'Wind', values: {
        strength: [3.2, 0, 30, .1, 'Strength'],
        speed:    [1, 0, 6, .05, 'Speed'],
        gust:     [1, 0, 6, .05, 'Gust when leaving'],
    } },
    cursor: { title: 'Cursor', values: {
        movement:  [1, 0, 4, .05, 'Movement'],
        reach:     [1, .3, 3, .05, 'Reach'],
        settle:    [4.6, 1, 14, .1, 'Settle speed'],                  // low is bouncy, high is stiff
        stiffness: [52, 5, 200, 1, 'Spring back'],
        furthest:  [26, 2, 100, 1, 'Furthest push'],
        petals:    [1, 0, 4, .05, 'Petal fall'],                      // 0 for never
    } },
    falling: { title: 'Falling petals', values: {
        every:    [[5, 11], .2, 60, .1, 'One every (seconds)'],
        speed:    [[46, 66], 5, 300, 1, 'Falling speed'],
        swing:    [34, 0, 200, 1, 'Swing'],
        spin:     [1, 0, 5, .05, 'Spin'],
        distance: [.8, .1, 3, .05, 'Distance (screens)'],
        regrow:   [[4, 12], 0, 60, .5, 'Grows back after'],
    } },
    picture: { title: 'Picture', values: {
        dots:    [1, .5, 4, .1, 'Dot size'],
        shadow:  [.14, 0, .5, .01, 'Shadows'],
        outline: [.2, 0, .8, .01, 'Outline'],
        light:   [0, -.5, .5, .01, 'Plants lighter'],
        bands:   [1, 0, 4, .05, 'Bands in the sky'],
        near:    [.12, 0, 1, .01, 'Fade: near plants'],
        middle:  [.42, 0, 1, .01, 'Fade: middle plants'],
        far:     [.69, 0, 1, .01, 'Fade: far plants'],
    } },
    edges: { title: 'Edge between sections', values: {
        width:  [8, 8, 400, 1, 'Scallop width'],
        height: [0, 0, 120, 1, 'Scallop height'],
        line:   [0, 0, 10, 1, 'Line (dots)'],
        shade:  [15, 0, 30, 1, 'Shadow (dots)'],
    } },
}

const copy = value => Array.isArray(value) ? [...value] : value
export const defaultsOf = name => Object.fromEntries(Object.entries(FOLDERS[name].values).map(([key, [value]]) => [key, copy(value)]))

/* The values in use: tweaks.wind.strength, tweaks.background.count[0]... */
export const tweaks = Object.fromEntries(Object.keys(FOLDERS).map(name => [name, defaultsOf(name)]))

/* Only what differs from the values above */
export function changedTweaks() {
    const changed = {}
    for (const name in FOLDERS) for (const [key, value] of Object.entries(defaultsOf(name))) {
        if (String(value) !== String(tweaks[name][key])) (changed[name] ??= {})[key] = tweaks[name][key]
    }
    return changed
}
