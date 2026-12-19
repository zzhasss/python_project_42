// Короткие иллюстрации для главной страницы.
const groups = [
    {name: 'Поиск', color: '#5054d9'},
    {name: 'Сортировки', color: '#16836d'},
    {name: 'Графы', color: '#8953c7'}
]
const sceneDuration = 4800
const clamp = value => Math.max(0, Math.min(1, value))
function ease(value) {
    const t = clamp(value)
    return t * t * (3 - 2 * t)
}

function searchArt(t) {
    const values = [4, 8, 2, 6, 7, 3, 9]
    const step = Math.min(4, Math.floor(t * 6))
    const position = step + (step < 4 ? ease((t * 6 - step - 0.4) / 0.6) : 0)
    const x = 81 + 66 * position
    const boxes = values.map((value, i) => {
        const active = step === i
        const color = active ? '#5357df' : '#eeefff'
        return `<rect x="${53 + i * 66}" y="150" width="56" height="65" rx="13" fill="${color}"/>
                <text x="${81 + i * 66}" y="192" font-size="27" fill="${active ? 'white' : '#4549af'}">${value}</text>`
    }).join('')
    return boxes + `<g transform="translate(${x} 102)">
        <path d="M17 17 L32 32" stroke="#5357df" stroke-width="8" stroke-linecap="round"/>
        <circle r="24" fill="#ffffff" stroke="#5357df" stroke-width="5"/>
        <text y="8" font-size="24" fill="#5357df">7</text></g>`
}

const initialBars = [3, 1, 5, 2, 7, 4, 6]
const swaps = [0, 2, 1, 4, 3, 5]
function sortingArt(t) {
    const bars = initialBars.slice()
    const progress = Math.min(swaps.length, t * 7.5)
    const step = Math.floor(progress)
    for (const i of swaps.slice(0, step)) {
        [bars[i], bars[i + 1]] = [bars[i + 1], bars[i]]
    }
    const left = swaps[step]
    const offset = ease((progress - step) * 1.45)
    return bars.map((v, i) => {
        const direction = i === left ? 1 : i === left + 1 ? -1 : 0
        const height = 28 + v * 22
        const x = 62 + 65 * (i + direction * offset)
        const y = 247 - height - direction * Math.sin(offset * Math.PI) * 15
        const color = direction ? '#ef9d4c' : '#239a84'
        return `<rect x="${x}" y="${y}" width="44" height="${height}" rx="9" fill="${color}"/>`
    }).join('')
}

function traversalArt(t) {
    const nodes = [[74,156],[205,80],[205,232],[352,80],[352,232],[484,156]]
    const links = [[0,1],[0,2],[1,3],[2,4],[3,5],[4,5]]
    const step = Math.min(5, Math.floor(t * 7))
    const paths = links.map(([a,b]) => {
        const [x,y] = nodes[a]
        const [u,v] = nodes[b]
        return `<path d="M${x} ${y} L${u} ${v}" stroke="${b <= step && a !== 4 ? '#8953c7' : '#dfcfef'}" stroke-width="5"/>`
    })
    return paths.join('') + nodes.map(([x,y], i) => `
        <g transform="translate(${x} ${y})">
          ${i === step ? '<circle r="39" fill="#eddfff"/>' : ''}
          <circle r="27" fill="${i <= step ? '#8953c7' : 'white'}" stroke="#8953c7" stroke-width="3"/>
          <text y="8" font-size="22" fill="${i <= step ? 'white' : '#7844b5'}">${'ABCDEF'[i]}</text>
        </g>`).join('')
}

function sceneAt(ms) {
    const i = Math.floor(ms / sceneDuration) % 3
    const t = (ms % sceneDuration) / sceneDuration
    const draw = [searchArt, sortingArt, traversalArt][i]
    const opacity = 1 - ease((t - 0.93) / 0.07)
    const dots = groups.map((group, index) =>
        `<rect x="${241 + 29 * index}" y="315" width="18" height="5" rx="2.5" fill="${index === i ? group.color : '#dfe3ed'}"/>`
    ).join('')
    return `<g text-anchor="middle" font-family="Arial, sans-serif" font-weight="bold">
        <g opacity="${opacity}">${draw(t)}
          <text x="279" y="295" font-size="20" fill="${groups[i].color}">${groups[i].name}</text>
        </g>${dots}</g>`
}

function showcase() {
    const svg = document.querySelector('.showcase')
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
        svg.innerHTML = sceneAt(3800)
        return
    }
    const start = performance.now()
    let lastFrame = -Infinity
    function tick(now) {
        if (now - lastFrame >= 1000 / 30) {
            svg.innerHTML = sceneAt(Math.max(0, now - start))
            lastFrame = now
        }
        requestAnimationFrame(tick)
    }
    tick(start)
}

showcase()
