import EventEmitter from './EventEmitter.js'

/* The pointer. x and y are measured from the top left of the page, not the window. Emits:
   'move' { x, y, dx, dy, seconds }   distance and time since the last move
   'down' { x, y, target } */
export default class Input extends EventEmitter {
    constructor() {
        super()
        this.last = null

        addEventListener('pointermove', event => {
            const { clientX: x, clientY: y, timeStamp: time } = event
            // After a pause the pointer may come back anywhere: that jump isn't a stroke
            if (this.last && time - this.last.time < 200) {
                this.trigger('move', { x, y: y + scrollY, dx: x - this.last.x, dy: y - this.last.y, seconds: Math.max(8, time - this.last.time) / 1000 })
            }
            this.last = { x, y, time }
        }, { passive: true })

        addEventListener('pointerdown', event => {
            this.trigger('down', { x: event.clientX, y: event.clientY + scrollY, target: event.target })
        }, { passive: true })
    }
}
