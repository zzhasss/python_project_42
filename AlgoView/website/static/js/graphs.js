// Сервер вычисляет обход. В браузере остаются раскладка графа и проигрыватель.
const byId = id => document.getElementById(id)
const form = byId('graph-form')
const fields = form.elements
const bfs = form.dataset.mode === 'bfs'
const network = byId('network')
const svg = byId('edges')
const other = byId('other')
const otherPath = other.pathname
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
let graph = null
let editing = false
let first = null
let loading = false
let vertices = []
let lines = new Map()

function edgeKey(a, b) {
    return Math.min(a, b) + '-' + Math.max(a, b)
}

function startOptions(n, start) {
    if (!Number.isInteger(n) || n < 3 || n > 20) return
    fields.start.replaceChildren()
    for (let i = 1; i <= n; i++) fields.start.add(new Option(i, i))
    fields.start.value = start <= n ? start : 1
}

// Координаты в долях ширины и высоты. Смена алгоритма не меняет раскладку.
function layout(kind, n) {
    const points = []
    const cols = Math.ceil(Math.sqrt(n))
    if (kind === 'tree') {
        let leaf = 0
        function branch(v, level) {
            let x
            if (v * 2 > n) x = leaf++
            else {
                x = branch(v * 2, level + 1)
                if (v * 2 + 1 <= n) x = (x + branch(v * 2 + 1, level + 1)) / 2
            }
            points[v - 1] = [x, level / Math.floor(Math.log2(n))]
            return x
        }
        branch(1, 0)
        for (const point of points) point[0] /= leaf - 1
    } else if (kind === 'grid' || kind === 'path') {
        const width = kind === 'path' ? Math.min(7, n) : cols
        const rows = Math.ceil(n / width)
        for (let i = 0; i < n; i++) {
            const row = Math.floor(i / width)
            const x = (i % width) / (width - 1)
            points.push([kind === 'path' && row % 2 ? 1 - x : x, rows === 1 ? .5 : row / (rows - 1)])
        }
    } else {
        if (kind === 'star') points.push([.5, .5])
        const count = n - points.length
        for (let i = 0; i < count; i++) {
            const angle = 2 * Math.PI * i / count - Math.PI / 2
            points.push([.5 + .5 * Math.cos(angle), .5 + .5 * Math.sin(angle)])
        }
    }
    return points
}

function resizeGraph() {
    if (!graph) return
    const {size: n, kind} = graph
    const points = layout(kind, n)
    const container = byId('canvas-scroll').clientWidth
    let height = n <= 8 ? 280 : n <= 14 ? 330 : 395
    if (kind === 'path' && n <= 7) height = 152
    const pad = 38
    const width = Math.max(container, kind === 'tree' ? Math.ceil(n / 2) * 34 + 35 :
        kind === 'path' ? Math.min(n, 7) * 46 + 28 : n > 14 ? 330 : 244)
    const span = Math.min(width - pad * 2, kind === 'tree' && n <= 7 ? 395 : 560)
    const coords = points.map(([x, y]) => [width / 2 + (x - .5) * span, pad + y * (height - 2 * pad)])
    let diameter = 53
    for (const [i, [x, y]] of coords.entries()) {
        for (const [u, v] of coords.slice(0, i)) diameter = Math.min(diameter, Math.hypot(x-u, y-v) * .75)
    }
    network.style.width = width + 'px'
    network.style.height = height + 'px'
    network.style.setProperty('--size', Math.floor(diameter) + 'px')
    svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height)
    coords.forEach(([x, y], i) => {
        vertices[i].style.left = x + 'px'
        vertices[i].style.top = y + 'px'
    })
    for (const [a, b] of graph.edges) {
        const line = lines.get(edgeKey(a, b))
        const [x1, y1] = coords[a - 1]
        const [x2, y2] = coords[b - 1]
        for (const [attr, value] of Object.entries({x1, y1, x2, y2})) line.setAttribute(attr, value)
    }
}
new ResizeObserver(resizeGraph).observe(byId('canvas-scroll'))

function buildGraph() {
    vertices.forEach(node => node.remove())
    vertices = []
    lines.clear()
    svg.replaceChildren()
    for (const [a, b] of graph.edges) {
        const line = document.createElementNS(svg.namespaceURI, 'line')
        svg.append(line)
        lines.set(edgeKey(a, b), line)
    }
    for (let v = 1; v <= graph.size; v++) {
        const button = document.createElement('button')
        button.className = 'vertex'
        button.textContent = v
        button.onclick = () => selectVertex(v)
        network.append(button)
        vertices.push(button)
    }
    resizeGraph()
}

// Существующие номера плавно сдвигаются, когда из очереди уходит первый.
function tokens(id, values, head) {
    const box = byId(id)
    const old = new Map()
    // Сначала измеряем весь ряд, затем удаляем вынутые элементы.
    for (const el of box.children) {
        old.set(Number(el.textContent), {el, rect: el.getBoundingClientRect()})
    }
    for (const [v, item] of old) {
        if (!values.includes(v)) item.el.remove()
    }
    values.forEach((v, i) => {
        const item = old.get(v)
        const el = item ? item.el : document.createElement('span')
        el.textContent = v
        el.className = head === v ? 'head' : ''
        if (box.children[i] !== el) box.insertBefore(el, box.children[i] || null)
    })
    if (reduced.matches) return
    for (const el of box.children) {
        const item = old.get(Number(el.textContent))
        const rect = el.getBoundingClientRect()
        const dx = item ? item.rect.left - rect.left : 0
        const dy = item ? item.rect.top - rect.top : 6
        if (dx || dy) el.animate([{transform:'translate(' + dx + 'px,' + dy + 'px)', opacity:item ? 1 : 0},
            {transform:'none',opacity:1}], {duration:Math.min(220, delay() * .6), easing:'ease-out'})
    }
}

function show(index) {
    current = index
    const s = graph.steps[index]
    const end = index === graph.steps.length - 1
    const paths = new Set(s.links.map(([a,b]) => edgeKey(a,b)))
    const route = new Set()
    if (!bfs) {
        for (let i = 1; i < s.pending.length; i++) route.add(edgeKey(s.pending[i-1],s.pending[i]))
    }
    for (const [key, line] of lines) {
        line.classList.toggle('used', paths.has(key))
        line.classList.toggle('route', route.has(key))
        line.classList.toggle('checking', Boolean(s.edge && edgeKey(...s.edge) === key))
    }
    vertices.forEach((el, i) => {
        const v = i + 1
        const state = s.current === v ? 'active' : s.finished.includes(v) ? 'closed' :
            s.pending.includes(v) ? 'waiting' : 'new'
        el.className = 'vertex ' + state
        const label = {active:'текущая', closed:'завершена', waiting:bfs?'в очереди':'в стеке', new:'не открыта'}
        el.setAttribute('aria-label', 'Вершина ' + v + ', ' + label[state])
    })
    const scroll = byId('canvas-scroll')
    const focus = s.current || (index === 0 ? graph.start : null)
    if (focus && !editing) {
        const x = vertices[focus - 1].offsetLeft
        if (x < scroll.scrollLeft + 30 || x > scroll.scrollLeft + scroll.clientWidth - 30) {
            scroll.scrollTo({left: x - scroll.clientWidth / 2, behavior: reduced.matches ? 'instant' : 'smooth'})
        }
    }
    tokens('pending', s.pending, bfs ? s.pending[0] : s.pending.at(-1))
    tokens('visited', s.order)
    byId('message').textContent = s.message
    byId('message').className = end ? 'found' : ''
    byId('count').textContent = s.order.length + ' из ' + graph.size
    byId('scans').textContent = s.scans
    byId('metric').textContent = bfs ? (s.distance ?? (index === 0 ? 0 : '—')) : (s.pending.length ? s.pending.length - 1 : '—')
    byId('counter').textContent = 'Шаг ' + index + ' из ' + (graph.steps.length - 1)
    byId('timeline').value = index
    document.querySelectorAll('.source code > span').forEach((el,i) => el.classList.toggle('active', i+1 === s.line))
    controls()
}

function controls() {
    const locked = !graph || loading || editing
    const end = graph && current === graph.steps.length - 1
    byId('play').textContent = timer !== null ? 'Пауза' : end ? 'Повторить' : 'Пуск'
    for (const id of ['play','speed','timeline']) byId(id).disabled = locked
    for (const id of ['next','finish']) byId(id).disabled = locked || end
    for (const id of ['reset','previous']) byId(id).disabled = locked || current === 0
    byId('discover').disabled = locked || !graph.steps.slice(current+1).some(s => s.order.length > graph.steps[current].order.length)
    byId('edit').disabled = loading || !graph
    for (const el of fields) el.disabled = loading || editing
    vertices.forEach(v => v.disabled = loading)
    byId('try-example').disabled = loading
}

function options() {
    return {size:graph.size, kind:graph.kind, start:graph.start,
            edges:graph.edges.map(([a,b])=>edgeKey(a,b)).join(',')}
}

async function load(params) {
    if (loading) return
    loading = true
    pause()
    byId('error').hidden = true
    try {
        const response = await fetch(form.action, {method:'POST', body:new URLSearchParams(params)})
        const data = await response.json()
        if (!response.ok) {
            byId('error').textContent = data.error
            byId('error').hidden = false
            return
        }
        graph = data
        current = 0
        fields.kind.value = graph.kind
        fields.size.value = graph.size
        startOptions(graph.size, graph.start)
        byId('graph-title').textContent = fields.kind.selectedOptions[0].textContent + ' · Старт ' + graph.start
        configureTimeline(graph.steps.length - 1)
        const query = '?' + new URLSearchParams(options())
        other.href = otherPath + query
        history.replaceState(null, '', location.pathname + query)
        buildGraph()
        show(0)
    } catch (error) {
        byId('error').textContent = 'Не удалось загрузить граф. Повторите генерацию.'
        byId('error').hidden = false
        console.error(error)
    } finally {
        loading = false
        controls()
    }
}

const editHint = 'Нажмите две вершины, чтобы добавить или удалить ребро. Повторный клик отменяет выбор.'
function edit(on) {
    pause()
    editing = on
    first = null
    byId('edit').setAttribute('aria-pressed', String(on))
    byId('edit').textContent = on ? 'Готово' : 'Изменить рёбра'
    byId('edit-help').textContent = editHint
    byId('edit-help').hidden = !on
    if (graph) show(0)
}

function selectVertex(v) {
    if (!editing) {
        load({...options(), start:v})
        return
    }
    if (!first) {
        first = v
        vertices[v-1].classList.add('selected')
        byId('edit-help').textContent = 'Выбрана вершина ' + v + '. Выберите вторую.'
        return
    }
    const a = first
    vertices[a-1].classList.remove('selected')
    first = null
    byId('edit-help').textContent = editHint
    if (a === v) return
    const edges = new Set(lines.keys())
    const key = edgeKey(a,v)
    const remove = edges.has(key)
    if (remove) edges.delete(key)
    else edges.add(key)
    byId('edit-help').textContent = 'Ребро ' + key + (remove ? ' удалено.' : ' добавлено.') + ' Выберите ещё две вершины или нажмите «Готово».'
    load({...options(), edges:[...edges].join(',')})
}

form.onsubmit = event => {
    event.preventDefault()
    load(new FormData(form))
}
fields.kind.onchange = pause
fields.size.oninput = () => startOptions(Number(fields.size.value), Number(fields.start.value))
fields.start.onchange = () => {
    if (graph && Number(fields.size.value) === graph.size && fields.kind.value === graph.kind) {
        load({...options(), start:fields.start.value})
    }
}
byId('edit').onclick = () => edit(!editing)
byId('reset').onclick = () => go(0)
byId('previous').onclick = () => go(current - 1)
byId('next').onclick = () => go(current + 1)
byId('finish').onclick = () => go(graph.steps.length - 1)
byId('discover').onclick = () => go(graph.steps.findIndex((s,i) => i>current && s.order.length>graph.steps[current].order.length))
byId('timeline').oninput = e => go(Number(e.target.value))
byId('play').onclick = () => timer === null ? play() : pause()
byId('speed').onchange = () => { if (timer !== null) { pause(); play() } }
document.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.target.closest('input,select,textarea,a,summary')) return
    if (e.key === ' ' && e.target.closest('button')) return
    const bounds = network.closest('.board').getBoundingClientRect()
    if (bounds.bottom <= 0 || bounds.top >= innerHeight) return
    const id = {' ': 'play', ArrowRight: 'next', ArrowLeft: 'previous'}[e.key]
    if (id) { e.preventDefault(); byId(id).click() }
})
form.addEventListener('quiz-example', event => {
    if (loading) return
    edit(false)
    load(event.detail)
})
const initialGraph = new URLSearchParams(location.search)
if (!initialGraph.has('kind')) initialGraph.set('kind', 'random')
load(initialGraph)
