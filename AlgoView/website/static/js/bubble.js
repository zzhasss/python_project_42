// Последовательность шагов готовит Flask. Здесь только отображение и управление.
const checkpoint = 'pass'
const row = byId('bubbles')
const sea = row.parentElement
let minValue, maxValue

function explain(step) {
    const {action, values, index: i} = step
    if (action === 'start') return 'Сравниваем соседей слева направо. Какую пару придётся поменять первой?'
    if (action === 'done') return 'Готово! Все числа расположены по возрастанию.'
    if (action === 'pass') return 'Число ' + values[i] + ' на своём месте. В следующем проходе остановимся на одну позицию раньше.'
    if (action === 'swap') return 'Меняем местами. Теперь ' + values[i] + ' стоит слева от ' + values[i + 1] + '.'
    const a = values[i], b = values[i + 1]
    if (a > b) return a + ' > ' + b + '. Левое число больше, нужен обмен.'
    return a + (a === b ? ' = ' : ' < ') + b + '. Оставляем пару на месте.'
}

function prepareScene(values) {
    row.replaceChildren()
    minValue = Math.min(...values)
    maxValue = Math.max(...values)
    row.style.setProperty('--count', values.length)
    for (const value of values) {
        const slot = document.createElement('div')
        slot.className = 'slot'
        slot.append(document.createElement('span'))
        row.append(slot)
    }
    sea.scrollLeft = 0
}

// Пузырь уже в конечной ячейке. Начинаем движение из соседней.
function fly(orb, direction, backwards, contact) {
    const width = orb.parentElement.getBoundingClientRect().width
    const frames = []
    const arc = backwards ? -direction : direction
    for (let k = 0; k <= 24; k++) {
        const t = k / 24
        // В середине дуги расстояние между центрами чуть меньше суммы радиусов.
        const wave = Math.sin(Math.PI * t)
        const x = direction * width * (1 + Math.cos(Math.PI * t)) / 2
        const y = arc * contact * .46 * wave
        const squeeze = .08 * wave ** 8
        frames.push({transform: 'translate(' + x + 'px,' + y + 'px) scale(' +
            (1 + squeeze) + ',' + (1 - squeeze) + ')'})
    }
    orb.animate(frames, {duration: Math.min(780, delay() * .88), easing: 'ease-in-out'})
}

function draw(step, backwards, adjacent) {
    const {index, values, action} = step
    const pair = action === 'compare' || action === 'swap'
    for (let i = 0; i < values.length; i++) {
        const slot = row.children[i]
        const orb = slot.firstChild
        for (const anim of orb.getAnimations()) anim.cancel()
        const value = values[i]
        const ratio = maxValue === minValue ? .5 : (value - minValue) / (maxValue - minValue)
        orb.style.setProperty('--diameter', (69 + 27 * ratio) + '%')
        orb.textContent = value
        orb.className = value === 100 ? 'orb wide' : 'orb'
        if (i >= values.length - step.fixed) orb.classList.add('fixed')
        if (pair && (i === index || i === index + 1)) {
            const aqua = action === 'compare' ? i === index : i === index + 1
            orb.classList.add(aqua ? 'aqua' : 'peach')
        }
    }
    // Прокручиваем только когда активная пара выходит за границы окна.
    const width = row.firstElementChild.getBoundingClientRect().width
    const start = (index ?? 0) * width
    const end = start + (pair ? 2 : 1) * width + 12
    if (start < sea.scrollLeft || end > sea.scrollLeft + sea.clientWidth) {
        sea.scrollLeft = start - width
    }
    if (adjacent && !reduced.matches && (backwards || action === 'swap')) {
        const left = row.children[index].firstChild
        const right = row.children[index + 1].firstChild
        const contact = (left.offsetWidth + right.offsetWidth) / 2
        fly(left, 1, backwards, contact)
        fly(right, -1, backwards, contact)
    }
}

function show(n) {
    const adjacent = Math.abs(n - current) === 1
    const backwards = current === n + 1 && steps[current].action === 'swap'
    current = n
    const step = steps[n]
    draw(step, backwards, adjacent)
    byId('pass').textContent = step.pass ? 'Проход ' + step.pass + ' из ' + (step.values.length - 1) : 'По возрастанию'
    byId('counter').textContent = 'Шаг ' + n + ' из ' + (steps.length - 1)
    byId('timeline').value = n
    byId('message').textContent = explain(step)
    byId('message').className = step.action === 'done' ? 'found' : step.action
    for (const key of ['swaps', 'fixed', 'comparisons']) byId(key).textContent = step[key]
    document.querySelectorAll('.source code > span').forEach((line, i) => {
        const swapping = step.action === 'swap' && i >= 4 && i <= 6
        line.classList.toggle('active', swapping || i + 1 === step.line)
    })
    controls()
}

load()
