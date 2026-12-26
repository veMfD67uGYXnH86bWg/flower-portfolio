import EventEmitter from './EventEmitter.js'

/* Emits 'tick' every frame. delta and elapsed are in milliseconds. */
export default class Time extends EventEmitter {
    constructor() {
        super()
        this.start = performance.now()
        this.current = this.start
        this.elapsed = 0
        this.delta = 16
        requestAnimationFrame(() => this.tick())
    }

    tick() {
        const now = performance.now()
        this.delta = now - this.current
        this.current = now
        this.elapsed = now - this.start
        this.trigger('tick')
        requestAnimationFrame(() => this.tick())
    }
}
