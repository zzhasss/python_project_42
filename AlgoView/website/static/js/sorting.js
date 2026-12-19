// Общие настройки сортировок. Функции show и prepareScene задаёт выбранный урок.
const byId = id => document.getElementById(id)
const form = byId('settings')
const fields = form.elements
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
let steps = []
let loading = false

function controls() {
    byId('try-example').disabled = loading
    const locked = loading || !steps.length
    const last = current === steps.length - 1
    byId('play').textContent = timer !== null ? 'Пауза' : last ? 'Повторить' : 'Пуск'
    byId('play').disabled = byId('timeline').disabled = locked
    byId('reset').disabled = byId('previous').disabled = locked || current === 0
    byId('next').disabled = byId('skip').disabled = byId('finish').disabled = locked || last
}

function updateMode() {
    const manual = fields.mode.value === 'manual'
    for (const label of form.querySelectorAll('.field')) {
        label.hidden = label.classList.contains('manual') !== manual
        label.querySelector('input,select').disabled = label.hidden
    }
    form.querySelector('button').textContent = manual ? 'Применить' : 'Сгенерировать'
}

async function load() {
    if (loading) return
    loading = true
    pause()
    const body = new FormData(form)
    byId('error').hidden = true
    for (const field of fields) field.disabled = true
    try {
        const response = await fetch(form.action, {method: 'POST', body})
        const result = await response.json()
        if (!response.ok) {
            byId('error').textContent = result.error
            byId('error').hidden = false
            return
        }
        steps = result.steps
        current = 0
        configureTimeline(steps.length - 1)
        prepareScene(result.numbers)
        show(0)
    } catch {
        byId('error').textContent = 'Не удалось загрузить шаги сортировки. Проверьте запуск Flask.'
        byId('error').hidden = false
    } finally {
        loading = false
        for (const field of fields) field.disabled = false
        updateMode()
        controls()
    }
}

form.onsubmit = event => { event.preventDefault(); load() }
form.oninput = () => { pause(); updateMode(); byId('error').hidden = true }
byId('play').onclick = () => timer === null ? play() : pause()
byId('reset').onclick = () => go(0)
byId('previous').onclick = () => go(current - 1)
byId('next').onclick = () => go(current + 1)
byId('finish').onclick = () => go(steps.length - 1)
byId('skip').onclick = () => go(steps.findIndex((s, i) => i > current && [checkpoint, 'done'].includes(s.action)))
byId('timeline').oninput = event => go(Number(event.target.value))
byId('speed').onchange = () => {
    if (timer !== null) { pause(); play() }
}
document.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.target.closest('input,select,textarea,a,summary')) return
    if (event.target.closest('button') && event.key === ' ') return
    const bounds = document.querySelector('.board').getBoundingClientRect()
    if (bounds.bottom <= 0 || bounds.top >= innerHeight) return
    const key = {' ': 'play', ArrowRight: 'next', ArrowLeft: 'previous'}[event.key]
    if (key) { event.preventDefault(); byId(key).click() }
})
// Инициализация после загрузки сценария конкретной сортировки.
fields.mode.value = 'generate'
fields.order.value = 'random'
updateMode()
