import Experience from '../Experience.js'
import Garden from './Garden/Garden.js'

export default class World {
    constructor() {
        this.experience = new Experience()
        this.resources = this.experience.resources

        this.resources.on('ready', async () => {
            // The garden grows around the words, so it needs their real size: wait for the font.
            // If it never comes, plant around the fallback font instead.
            await document.fonts.load('500 60px "HarmonyOS Sans"').catch(() => {})
            this.garden = new Garden()
        })
    }

    update() {
        this.garden?.update()
    }
}
