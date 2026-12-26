export default class EventEmitter {
    constructor() {
        this.callbacks = {}
    }

    on(name, callback) {
        (this.callbacks[name] ??= []).push(callback)
        return this
    }

    off(name, callback) {
        this.callbacks[name] = callback ? this.callbacks[name]?.filter(c => c !== callback) : []
        return this
    }

    trigger(name, ...args) {
        for (const callback of [...(this.callbacks[name] ?? [])]) callback(...args)
        return this
    }
}
