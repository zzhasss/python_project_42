const taskSets = document.querySelectorAll('.problem-set')
const previousTasks = document.getElementById('previous-tasks')
const nextTasks = document.getElementById('next-tasks')
const taskPage = document.getElementById('task-page')
let turns = 0

// Список циклический, поэтому для возврата достаточно счётчика переходов.
function changeTasks(direction) {
    turns += direction
    const index = turns % taskSets.length
    taskSets.forEach((group, i) => { group.hidden = i !== index })
    showSyncStatus()
    previousTasks.disabled = turns === 0
    taskPage.textContent = 'Подборка ' + (index + 1) + ' из ' + taskSets.length
}

previousTasks.onclick = () => changeTasks(-1)
nextTasks.onclick = () => changeTasks(1)

const syncInfo = document.getElementById('sync-info')
const taskRows = document.querySelectorAll('.problem-row')
let syncState = 'cached'
let startedSync = false

// Метка относится к видимой тройке. Не выдаём частичный ответ за полное обновление.
function showSyncStatus() {
    const rows = taskSets[turns % taskSets.length].querySelectorAll('.problem-row')
    const times = Array.from(rows, row => Number(row.dataset.synced))
    const oldest = Math.min(...times)
    let label = 'Статистика пока не загружена'
    if (oldest) {
        const date = new Date(oldest * 1000).toLocaleString('ru-RU', {
            dateStyle: 'short', timeStyle: 'short'
        })
        label = (oldest === Math.max(...times) ? 'Обновлено ' : 'Самые ранние данные от ') + date
    } else if (times.some(Boolean)) {
        label = 'Статистика доступна для части задач'
    }
    if (syncState === 'loading') label = 'Обновляем статистику…'
    if (syncState === 'offline') label = 'Нет связи. Показываем сохранённые задачи. ' + label
    syncInfo.textContent = 'Codeforces · ' + label
    syncInfo.dataset.state = syncState
}

function updateTask(row, problem) {
    row.querySelector('strong').textContent = problem.name
    row.querySelector('.rating').textContent = 'Рейтинг ' + problem.rating
    const solved = row.querySelector('.solved')
    solved.hidden = problem.solved === null
    solved.textContent = solved.hidden ? '' : 'Решили ' + problem.solved.toLocaleString('ru-RU') + ' чел.'
    row.dataset.synced = problem.synced || 0
    const tags = problem.tags.map(name => {
        const tag = document.createElement('span')
        tag.textContent = name
        return tag
    })
    row.querySelector('.problem-tags').replaceChildren(...tags)
}

async function syncTasks() {
    if (startedSync) return
    startedSync = true
    syncState = 'loading'
    showSyncStatus()
    try {
        const response = await fetch(nextTasks.dataset.url, {method: 'POST'})
        if (!response.ok) throw new Error('Не удалось загрузить данные')
        const data = await response.json()
        for (const row of taskRows) {
            const problem = data.problems[row.dataset.code]
            if (problem) updateTask(row, problem)
        }
        syncState = data.offline ? 'offline' : data.status
    } catch {
        syncState = 'offline'
    }
    showSyncStatus()
}

// Один фоновый запрос при появлении блока, без задержки при открытии урока.
showSyncStatus()
nextTasks.addEventListener('click', syncTasks, {once: true})
if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) {
            observer.disconnect()
            syncTasks()
        }
    })
    observer.observe(document.querySelector('.problems'))
} else {
    syncTasks()
}
