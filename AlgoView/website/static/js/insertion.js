// Карты создаются один раз. На каждом шаге Flask передаёт их порядок.
const checkpoint = 'insert'
const deck = byId('deck')
const table = deck.parentElement
const gap = byId('gap')
let cards = []

// Номер клетки в сетке 3 × 5. Для больших значений рисуем одну крупную масть.
const layouts = {
    2: [1,13], 3: [1,7,13], 4: [0,2,12,14], 5: [0,2,7,12,14],
    6: [0,2,6,8,12,14], 7: [0,2,4,6,8,12,14],
    8: [0,2,4,6,8,10,12,14], 9: [0,2,3,5,7,9,11,12,14],
    10: [0,2,3,5,6,8,9,11,12,14]
}

function createCard(value, id) {
    const suit = ['♣', '♦', '♠', '♥'][id % 4]
    const card = document.createElement('div')
    card.className = 'playing-card'
    card.classList.toggle('red', id % 2 === 1)
    card.classList.toggle('wide', value === 100)
    card.setAttribute('aria-hidden', 'true')
    const rank = document.createElement('span')
    rank.className = 'rank'
    rank.textContent = value
    const pips = document.createElement('span')
    pips.className = 'pips'
    if (layouts[value]) {
        for (const cell of layouts[value]) {
            const pip = document.createElement('i')
            pip.textContent = suit
            pip.style.gridColumn = cell % 3 + 1
            pip.style.gridRow = Math.floor(cell / 3) + 1
            pips.append(pip)
        }
    } else {
        pips.classList.add('solo')
        pips.textContent = suit
    }
    card.append(rank, pips, rank.cloneNode(true))
    card.dataset.value = value
    deck.append(card)
    return card
}

function position(element, pos) {
    const center = (cards.length - 1) / 2
    const offset = (pos - center) / center
    const fan = Math.max(0, Math.min(1, (12 - cards.length) / 4))
    element.style.setProperty('--pos', pos)
    element.style.setProperty('--angle', offset * fan * 9 + 'deg')
    element.style.setProperty('--drop', offset * offset * fan * .18)
}

function draw(step, animate) {
    const {order, action, inserts, gap: hole} = step
    const ms = animate && !reduced.matches ? Math.min(520, delay() * .76) : 0
    deck.style.setProperty('--move', ms + 'ms')
    gap.hidden = hole === null
    if (!gap.hidden) position(gap, hole)
    order.forEach((id, pos) => {
        const card = cards[id]
        position(card, pos)
        card.classList.toggle('held', pos === hole)
        card.classList.toggle('neighbour', action === 'compare' && pos === hole - 1)
        card.classList.toggle('sorted', pos <= inserts + (hole === null ? 0 : 1) && pos !== hole)
        card.classList.toggle('landing', action === 'insert' && id === inserts)
    })
    deck.setAttribute('aria-label', order.map((id, pos) =>
        cards[id].dataset.value + (pos === hole ? ' поднята' : '')).join(', '))
    const width = (deck.offsetWidth - 32) / cards.length
    const focus = hole ?? (action === 'insert' ? order.indexOf(inserts) : 0)
    const left = Math.max(0, focus - 1) * width
    const right = (focus + 1) * width + 32
    if (left < table.scrollLeft || right > table.scrollLeft + table.clientWidth) {
        table.scrollLeft = Math.max(0, left - width)
    }
}

function show(n) {
    const step = steps[n]
    draw(step, Math.abs(n - current) === 1)
    current = n
    const turn = step.inserts + (step.gap === null ? 0 : 1)
    byId('pass').textContent = turn ? 'Вставка ' + turn + ' из ' + (cards.length - 1) : 'По возрастанию'
    byId('counter').textContent = 'Шаг ' + n + ' из ' + (steps.length - 1)
    byId('timeline').value = n
    byId('message').textContent = step.message
    byId('message').className = step.action === 'done' ? 'found' : step.action
    for (const key of ['comparisons', 'shifts', 'inserts']) byId(key).textContent = step[key]
    document.querySelectorAll('.source code > span').forEach((line, i) => {
        const secondLine = (step.action === 'shift' || step.action === 'lift') && i === step.line
        line.classList.toggle('active', secondLine || i + 1 === step.line)
    })
    controls()
}


function prepareScene(values) {
    deck.replaceChildren(gap)
    deck.style.setProperty('--count', values.length)
    cards = values.map(createCard)
    table.scrollLeft = 0
}

load()
