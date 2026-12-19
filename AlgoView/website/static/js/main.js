const themeButton = document.querySelector('.theme')

function setTheme(dark) {
    document.documentElement.classList.toggle('dark', dark)
    themeButton.setAttribute('aria-pressed', String(dark))
}

try {
    setTheme(localStorage.getItem('algoview-theme') === 'dark')
} catch {
    setTheme(false)
}

themeButton.addEventListener('click', () => {
    const dark = !document.documentElement.classList.contains('dark')
    setTheme(dark)
    try {
        localStorage.setItem('algoview-theme', dark ? 'dark' : 'light')
    } catch {
        // При запрете хранения данных тема действует в текущей вкладке.
    }
})

const filters = document.querySelectorAll('[data-filter]')
for (const filter of filters) {
    filter.addEventListener('click', () => {
        for (const button of filters) {
            button.setAttribute('aria-pressed', String(button === filter))
        }
        const selected = filter.dataset.filter
        for (const group of document.querySelectorAll('.group')) {
            group.hidden = selected !== 'all' && selected !== group.id
        }
    })
}
