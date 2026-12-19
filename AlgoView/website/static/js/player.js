// Сервер готовит шаги. Проигрыватель только показывает выбранный шаг.
const form = document.querySelector('#settings')
const fields = form.elements
const submit = form.querySelector('button')
const array = document.querySelector('#array')
const binary = array.classList.contains('binary')
const message = document.querySelector('#message')
const errorText = document.querySelector('#error')
const lines = document.querySelectorAll('.source code > span')
const play = document.querySelector('#play')
const previous = document.querySelector('#previous')
const next = document.querySelector('#next')
const reset = document.querySelector('#reset')
const timeline = document.querySelector('#timeline')
const speed = document.querySelector('#speed')

let steps = []
let current = 0
let timer = null
let loading = false

// Размер массива и задержка в миллисекундах при скорости 1×.
const timing = [
    [5, 1400], [10, 1200], [20, 700],
    [30, 500], [40, 400], [50, 350]
]

function stepDelay(size) {
    if (size <= timing[0][0]) return timing[0][1]
    for (let i = 1; i < timing.length; i++) {
        const [end, endDelay] = timing[i]
        if (size <= end) {
            const [start, startDelay] = timing[i - 1]
            const fraction = (size - start) / (end - start)
            return startDelay + fraction * (endDelay - startDelay)
        }
    }
    return timing[timing.length - 1][1]
}

function playbackDelay() {
    // У бинарного поиска даже на 50 элементах всего до шести проверок.
    const delay = binary ? 1550 : stepDelay(array.children.length)
    return delay / Number(speed.value)
}

// Одна лупа для всего массива. Её положение задаёт текущая ячейка.
const scanner = document.createElement('span')
scanner.className = 'scanner'
scanner.setAttribute('aria-hidden', 'true')
const glass = document.createElement('span')
glass.className = 'glass'
scanner.append(glass)

function moveScanner(index, origin) {
    for (const animation of scanner.getAnimations()) animation.cancel()
    scanner.remove()
    if (index === null) return

    const cell = array.children[index]
    cell.querySelector('b').append(scanner)
    cell.style.setProperty('--arrival', '0ms')
    if (!origin || matchMedia('(prefers-reduced-motion: reduce)').matches) return

    // Начинаем с фактического положения лупы, даже при быстром нажатии стрелок.
    const target = scanner.getBoundingClientRect()
    const dx = origin.left - target.left
    const dy = origin.top - target.top
    const rowChange = Math.abs(dy) > target.height / 2
    const duration = rowChange ? Math.min(460, playbackDelay() * 0.8)
                               : Math.min(195, playbackDelay() * 0.42)
    cell.style.setProperty('--arrival', duration + 'ms')

    // На повороте лупа приподнимается по дуге, затем опускается на число.
    const lift = rowChange ? target.height * 0.52 : 0
    const frames = []
    for (let i = 0; i <= 12; i++) {
        const t = i / 12
        const arc = 4 * t * (1 - t)
        const x = dx * (1 - t)
        const y = dy * (1 - t) - arc * lift
        const scale = rowChange ? 1 + arc * 0.1 : 1
        frames.push({transform: `translate(${x}px, ${y}px) scale(${scale})`})
    }
    scanner.animate(frames, {duration, easing: 'ease-in-out'})
}

function updateForm() {
    const manual = fields.mode.value === 'manual'
    for (const field of form.querySelectorAll('.generated')) {
        field.hidden = manual
        field.querySelector('input, select').disabled = manual
    }
    form.querySelector('.manual').hidden = !manual
    fields.numbers.disabled = !manual
    submit.textContent = manual ? 'Применить' : 'Сгенерировать'
    errorText.hidden = true
}

function createCells(numbers) {
    array.replaceChildren()
    const rows = Math.ceil(numbers.length / 5)
    array.style.setProperty('--mobile-columns', Math.ceil(numbers.length / rows))
    numbers.forEach((value, index) => {
        const cell = document.createElement('div')
        const number = document.createElement('b')
        const label = document.createElement('small')
        const digit = document.createElement('span')
        digit.className = value === 100 ? 'digit wide' : 'digit'
        digit.textContent = value
        number.append(digit)
        label.textContent = index
        if (binary) {
            const spring = document.createElement('span')
            spring.className = 'spring'
            spring.setAttribute('aria-hidden', 'true')
            cell.append(spring)
        }
        cell.append(number, label)
        array.append(cell)
    })
}

function updateControls() {
    const locked = loading || !steps.length
    const end = current === steps.length - 1
    document.getElementById('try-example').disabled = loading
    play.disabled = locked
    previous.disabled = locked || current === 0
    next.disabled = locked || end
    reset.disabled = locked || current === 0
    timeline.disabled = locked
    if (timer !== null) {
        play.textContent = 'Пауза'
    } else {
        play.textContent = end ? 'Повторить' : 'Пуск'
    }
}

function showLinear(step) {
    document.querySelector('#remaining').textContent =
        step.state === 'found' ? 0 : array.children.length - step.checks
    const origin = scanner.isConnected ? scanner.getBoundingClientRect() : null
    Array.from(array.children).forEach((cell, i) => {
        cell.className = i < step.checks ? 'past' : ''
        if (i === step.index) cell.className = step.state
    })
    moveScanner(step.index, origin)
}

// Переносим скобку в нужную ячейку, сохраняя её положение в начале движения.
function moveBracket(side, cell) {
    let bracket = array.querySelector('.bracket.' + side)
    if (!cell) {
        bracket?.remove()
        return
    }
    if (!bracket) {
        bracket = document.createElement('span')
        bracket.className = 'bracket ' + side
        bracket.setAttribute('aria-hidden', 'true')
        cell.append(bracket)
        return
    }
    if (bracket.parentElement === cell) return

    // При быстрой перемотке продолжаем с текущего места на экране.
    const from = bracket.getBoundingClientRect()
    for (const animation of bracket.getAnimations()) animation.cancel()
    cell.append(bracket)
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const to = bracket.getBoundingClientRect()
    const dx = from.left - to.left
    const dy = from.top - to.top
    const duration = Math.min(560, 240 + Math.hypot(dx, dy) * 0.6, playbackDelay() * 0.78)
    bracket.animate([
        {translate: dx + 'px ' + dy + 'px'},
        {translate: '0px 0px'}
    ], {duration, easing: 'cubic-bezier(.35, 0, .2, 1)'})
}

function showBinary(step) {
    const {left, right, index} = step
    document.querySelector('#bounds').textContent = '[' + left + ', ' + right + ']'
    let formula = 'Середина = (' + left + ' + ' + right + ') // 2'
    if (index !== null) formula += ' = ' + index
    if (left > right) formula = 'Интервал пуст'
    document.querySelector('#middle').textContent = formula
    document.querySelector('#remaining').textContent = step.right - step.left + 1
    Array.from(array.children).forEach((cell, i) => {
        const excluded = i < step.left || i > step.right
        cell.classList.toggle('excluded', excluded)
        cell.classList.toggle('probe', i === step.index && step.state === 'probe')
        cell.classList.toggle('hit', i === step.index && step.state === 'found')
    })
    moveBracket('left', left <= right ? array.children[left] : null)
    moveBracket('right', left <= right ? array.children[right] : null)
}

function showStep(index) {
    current = index
    const step = steps[current]
    timeline.value = current
    document.querySelector('#counter').textContent = 'Шаг ' + current + ' из ' + (steps.length - 1)
    document.querySelector('#index').textContent = step.index ?? '—'
    document.querySelector('#checks').textContent = step.checks
    message.textContent = step.message
    message.className = step.state

    if (binary) showBinary(step)
    else showLinear(step)
    lines.forEach((line, i) => line.classList.toggle('active', i + 1 === step.line))
    updateControls()
}

function pause() {
    clearInterval(timer)
    timer = null
    updateControls()
}

function start() {
    if (current === steps.length - 1) showStep(0)
    timer = setInterval(() => {
        showStep(current + 1)
        if (current === steps.length - 1) pause()
    }, playbackDelay())
    updateControls()
}

function goTo(index) {
    pause()
    showStep(index)
}

async function loadExample() {
    if (loading) return
    loading = true
    pause()
    errorText.hidden = true
    const data = new FormData(form)
    const inputs = form.querySelectorAll('input:enabled, select:enabled, button')
    inputs.forEach(input => input.disabled = true)
    try {
        const response = await fetch(form.action, {method: 'POST', body: data})
        if (!response.ok) {
            const result = await response.json()
            errorText.textContent = result.error
            errorText.hidden = false
            return
        }
        const result = await response.json()
        steps = result.steps
        timeline.max = steps.length - 1
        document.querySelector('#goal').textContent = 'Ищем число ' + result.target
        createCells(result.numbers)
        showStep(0)
    } catch {
        errorText.textContent = 'Не удалось загрузить пример. Проверьте соединение и повторите попытку.'
        errorText.hidden = false
    } finally {
        loading = false
        inputs.forEach(input => input.disabled = false)
        updateControls()
    }
}

form.addEventListener('submit', event => {
    event.preventDefault()
    loadExample()
})
form.addEventListener('input', () => {
    pause()
    updateForm()
})
play.onclick = () => timer === null ? start() : pause()
previous.onclick = () => goTo(current - 1)
next.onclick = () => goTo(current + 1)
reset.onclick = () => goTo(0)
timeline.oninput = () => goTo(Number(timeline.value))
speed.onchange = () => {
    if (timer !== null) {
        pause()
        start()
    }
}

document.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    if (event.target.closest('input, select, textarea, a, summary')) return
    const board = document.querySelector('.board')
    const bounds = board.getBoundingClientRect()
    if (bounds.bottom <= 0 || bounds.top >= window.innerHeight) return
    if (event.target.closest('button') && event.key === ' ') return
    const buttons = {' ': play, ArrowRight: next, ArrowLeft: previous}
    const button = buttons[event.key]
    if (button && !button.disabled) {
        event.preventDefault()
        button.click()
    }
})

fields.mode.value = "generate"
updateForm()
loadExample()
