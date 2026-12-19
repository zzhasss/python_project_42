// В уроках графов и сортировок show(n) рисует шаг, controls() обновляет кнопки.
let current = 0
let timer = null

// Сохраняем полную историю. Ограничиваем только число кадров автопоказа.
const maxFrames = 300
const targetTime = 42000

function configureTimeline(last) {
    document.getElementById('timeline').max = last
    document.getElementById('auto-note').hidden = last <= maxFrames
}

function delay() {
    const frames = Math.min(maxFrames, Number(document.getElementById('timeline').max))
    const speed = Number(document.getElementById('speed').value)
    return Math.min(1150, targetTime / Math.max(1, frames)) / speed
}

function pause() {
    clearInterval(timer)
    timer = null
    controls()
}

function play() {
    const last = Number(document.getElementById('timeline').max)
    if (current === last) show(0)
    const start = current
    // При возобновлении сохраняем темп, даже если начали с середины.
    const frames = Math.ceil(Math.min(last, maxFrames) * (last - start) / last)
    let frame = 0
    timer = setInterval(() => {
        frame++
        show(start + Math.floor(frame * (last - start) / frames))
        if (frame === frames) pause()
    }, delay())
    controls()
}

function go(n) {
    pause()
    show(n)
}
