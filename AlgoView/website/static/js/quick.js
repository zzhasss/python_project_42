// Flask вычисляет порядок кубиков и границы, проигрыватель показывает шаги.
const checkpoint = 'partition'
const strip = byId('strip')
const table = byId('track')
const overview = byId('overview')
const magnet = byId('magnet')
let numbers = []
let tiles = []

function prepareScene(values) {
    numbers = values
    for (const el of strip.querySelectorAll('.tile, .tick')) el.remove()
    overview.replaceChildren()
    const frame = document.createElement('span')
    frame.id = 'window'
    overview.append(frame)
    strip.style.setProperty('--n', values.length)
    strip.classList.toggle('compact', values.length > 8 && values.length <= 15)
    strip.classList.toggle('zoom', values.length > 15)
    tiles = values.map((value, index) => {
        overview.append(document.createElement('i'))
        const tile = document.createElement('div')
        tile.className = 'tile'
        const face = document.createElement('b')
        face.textContent = value
        if (value === 100) face.className = 'wide'
        tile.append(face)
        const tick = document.createElement('small')
        tick.className = 'tick'
        tick.style.setProperty('--pos', index)
        tick.textContent = index
        strip.append(tick)
        strip.append(tile)
        return tile
    })
    const viewport = document.createElement('span')
    viewport.id = 'viewport'
    overview.append(viewport)
    table.scrollLeft = 0
}

function zone(s, pos) {
    if (s.fixed[pos]) return 'equal secured'
    if (pos < s.lo || pos > s.hi) return 'dim'
    if (pos < s.lt) return 'less'
    if (pos > s.gt) return 'more'
    if (pos < s.i || s.order[pos] === s.pivot) return 'equal'
    return ''
}

// Указатель не подменяет опору, когда она за пределами видимой области.
function updateView() {
    if (!tiles.length) return
    const width = tiles[0].getBoundingClientRect().width
    const viewport = byId('viewport')
    const left = Math.max(0, table.scrollLeft - 19)
    const right = Math.min(width * numbers.length, table.scrollLeft + table.clientWidth - 19)
    viewport.hidden = table.scrollWidth <= table.clientWidth
    viewport.style.left = 100 * left / (width * numbers.length) + '%'
    viewport.style.width = 100 * (right - left) / (width * numbers.length) + '%'
    const marker = byId('offscreen')
    const x = magnet.getBoundingClientRect().left - table.getBoundingClientRect().left
    const before = x < 0
    marker.hidden = magnet.hidden || (!before && x + magnet.getBoundingClientRect().width <= table.clientWidth)
    marker.className = before ? 'before' : 'after'
    marker.textContent = before ? '← Опора ' + magnet.dataset.value : 'Опора ' + magnet.dataset.value + ' →'
}
table.addEventListener('scroll', updateView)
magnet.addEventListener('transitionend', updateView)
magnet.addEventListener('transitionrun', event => {
    if (event.propertyName !== 'left') return
    function follow() {
        updateView()
        if (magnet.getAnimations().some(a => a.transitionProperty === 'left')) requestAnimationFrame(follow)
    }
    requestAnimationFrame(follow)
})

function draw(s, animate, pair) {
    const ms = animate && !reduced.matches ? Math.min(545, delay() * .77) : 0
    table.closest('.board').style.setProperty('--duration', ms + 'ms')
    const done = s.action === 'done'
    const active = s.action === 'compare' ? s.i : -1
    const pivotPos = s.order.indexOf(s.pivot)
    const max = Math.max(...numbers)
    for (const tile of [...tiles, magnet]) {
        for (const animation of tile.getAnimations()) {
            if (animation.id === 'arc') animation.cancel()
        }
    }
    s.order.forEach((id, pos) => {
        const tile = tiles[id]
        const color = zone(s, pos) + (pos === active ? ' focus' : '')
        tile.className = 'tile ' + color
        tile.style.setProperty('--pos', pos)
        const bar = overview.children[pos + 1]
        bar.className = color
        bar.style.height = (15 + 85 * numbers[id] / max) + '%'
    })
    // Опора определяется исходным индексом, даже когда несколько чисел равны.
    // Меняем координаты до измерения разметки, чтобы переходы начались вместе.
    strip.classList.toggle('complete', done)
    magnet.hidden = done || s.action === 'single'
    magnet.style.setProperty('--pos', pivotPos)
    magnet.dataset.value = numbers[s.pivot]
    // Горизонтальное движение задаёт CSS. Две дуги разводят кубики по высоте.
    if (pair && ms) {
        // Индексы остаются у своих позиций и не просвечивают сквозь обмен.
        for (const tick of strip.querySelectorAll('.tick')) {
            tick.animate([{opacity: 1}, {opacity: 0, offset: .18},
                {opacity: 0, offset: .82}, {opacity: 1}], {duration: ms})
        }
        pair.forEach((pos, j) => {
            const movingPivot = pos === pivotPos
            const lift = movingPivot ? -55 : pair.includes(pivotPos) ? 55 : j ? -55 : 55
            if (movingPivot) {
                magnet.animate([{transform:'none'}, {transform:'translateY(-46%)'}, {transform:'none'}],
                    {duration: ms, easing: 'ease-in-out', id: 'arc'})
            }
            tiles[s.order[pos]].animate([
                {transform: 'translateY(0)', zIndex: 5}, {transform: 'translateY(' + lift + '%)', zIndex: 5},
                {transform: 'translateY(0)', zIndex: 5}
            ], {duration: ms, easing: 'ease-in-out', id: 'arc'})
        })
    }
    const frame = byId('window')
    const first = overview.children[s.lo + 1]
    const last = overview.children[s.hi + 1]
    frame.style.left = first.offsetLeft + 'px'
    frame.style.width = (last.offsetLeft + last.offsetWidth - first.offsetLeft) + 'px'
    overview.setAttribute('aria-label', 'Массив ' + s.order.map(id => numbers[id]).join(', '))
    strip.querySelector('.left').style.setProperty('--pos', s.lo)
    strip.querySelector('.right').style.setProperty('--pos', s.hi + 1)
    strip.closest('.fieldbox').classList.toggle('finished', done)
    byId('pivot').textContent = done ? 'Готово' : s.action === 'single' ? 'На месте' : 'Опора ' + numbers[s.pivot]
    let focus = done ? 0 : pivotPos
    if (active >= 0) focus = active
    if (s.action === 'move' && !s.pair?.includes(pivotPos)) focus = Math.min(s.i, s.hi)
    const width = tiles[0].getBoundingClientRect().width
    const x = 19 + (focus + .5) * width
    if (done || x < table.scrollLeft + width || x > table.scrollLeft + table.clientWidth - width) {
        table.scrollTo({left: x - table.clientWidth / 2, behavior: ms > 250 ? 'smooth' : 'instant'})
    }
    updateView()
}

function show(n) {
    const step = steps[n]
    const pair = n < current ? steps[current].pair : step.pair
    draw(step, Math.abs(n - current) === 1, pair)
    current = n
    byId('segment').textContent = step.action === 'done' ? 'Массив отсортирован' :
        'Индексы ' + step.lo + '–' + step.hi
    byId('skip').textContent = ['partition', 'single'].includes(step.action) ? 'К следующему разделению' : 'Завершить разделение'
    byId('counter').textContent = 'Шаг ' + n + ' из ' + (steps.length - 1)
    byId('timeline').value = n
    byId('message').textContent = step.message
    byId('message').className = step.action === 'done' ? 'found' : step.action
    for (const key of ['comparisons', 'swaps', 'depth']) byId(key).textContent = step[key]
    const last = ({3:4, 7:9, 11:12, 15:16})[step.line] || step.line
    document.querySelectorAll('.source code > span').forEach((line, i) => {
        line.classList.toggle('active', i + 1 >= step.line && i + 1 <= last)
    })
    controls()
}

new ResizeObserver(() => {
    if (steps.length) draw(steps[current], false)
}).observe(overview)

load()
