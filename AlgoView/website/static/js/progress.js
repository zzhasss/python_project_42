// Один ключ на урок. Не перезаписываем прогресс других вкладок.
const progressPrefix = 'algoview-passed-'

function displayProgress() {
    for (const tag of document.querySelectorAll('[data-progress]')) {
        try {
            const passed = localStorage.getItem(progressPrefix + tag.dataset.progress) === '1'
            tag.classList.toggle('completed', passed)
            tag.hidden = !passed && tag.closest('#practice') !== null
            tag.textContent = passed ? '✓ Пройдено' : 'Интерактивный урок'
        } catch {
            // При запрете хранения оставляем исходную разметку.
        }
    }
}

function completeLesson(slug) {
    try {
        localStorage.setItem(progressPrefix + slug, '1')
        displayProgress()
        return 'Урок пройден!'
    } catch {
        return 'Все ответы верны! Браузер не разрешил сохранить отметку.'
    }
}

window.addEventListener('pageshow', displayProgress)
window.addEventListener('storage', displayProgress)
displayProgress()
