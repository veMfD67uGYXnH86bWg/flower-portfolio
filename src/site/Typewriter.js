/* Types a line, waits, rubs out what differs from the next one, and goes round again. */
export default class Typewriter {
    constructor(element) {
        this.element = element
        this.typed = document.createElement('span')
        this.typed.className = 'typed'
        this.rest = document.createElement('span')
        this.rest.className = 'rest'
    }

    start(lines) {
        this.stop()
        this.lines = lines
        this.element.ariaLabel = lines[0]                    // screen readers get one steady sentence

        if (lines.length < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) {
            this.element.textContent = lines[0]
            return
        }
        this.element.replaceChildren(this.typed, this.rest)
        this.line = 0
        this.count = 0
        this.draw()
        this.wait(.6, () => this.type())
    }

    /* Same line, other language: already typed, then carry on from there */
    translate(lines) {
        const line = (this.line ?? 0) % lines.length
        this.start(lines)
        if (!this.typed.isConnected) return                  // reduced motion: start() showed the line as it is
        clearTimeout(this.timer)
        this.line = line
        this.count = lines[line].length
        this.draw(true)
        this.wait(2.6, () => this.erase())
    }

    stop() {
        clearTimeout(this.timer)
        this.element.ariaLabel = null
    }

    wait(seconds, next) {
        this.timer = setTimeout(next, seconds * 1000)
    }

    draw(idle = false) {
        const line = this.lines[this.line]
        this.typed.textContent = line.slice(0, this.count)
        this.rest.textContent = line.slice(this.count)
        this.typed.classList.toggle('idle', idle)            // the caret only blinks at rest
    }

    type() {
        const line = this.lines[this.line]
        this.count++
        const done = this.count === line.length
        this.draw(done)
        if (done) return this.wait(2.6, () => this.erase())
        const pause = /[,\n]/.test(line[this.count - 1]) ? .22 : 0
        this.wait(.055 + Math.random() * .06 + pause, () => this.type())
    }

    erase() {
        const line = this.lines[this.line], next = this.lines[(this.line + 1) % this.lines.length]
        let same = 0
        while (same < line.length && line[same] === next[same]) same++
        if (this.count > same) {
            this.count--
            this.draw()
            return this.wait(.035, () => this.erase())
        }
        this.line = (this.line + 1) % this.lines.length
        this.draw()
        this.wait(.3, () => this.type())
    }
}
