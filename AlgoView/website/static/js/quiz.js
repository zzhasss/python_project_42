// Flask передаёт вопросы текущего урока из SQLite.
(() => {
    const panel = document.getElementById('practice')
    if (!panel) return
    const list = JSON.parse(document.getElementById('question-data').textContent)
    const answers = panel.querySelector('#answers')
    const feedback = panel.querySelector('#feedback')
    const next = panel.querySelector('#question-next')
    const question = panel.querySelector('#question')
    let index = 0
    let correctCount = 0

    function check(i) {
        const task = list[index]
        const correct = i === task.answer
        const buttons = answers.children
        for (const button of buttons) button.disabled = true
        buttons[task.answer].classList.add('correct')
        if (!correct) buttons[i].classList.add('wrong')
        const result = correct ? 'Верно! ' : 'Правильный ответ — ' + task.options[task.answer] + '. '
        feedback.textContent = result + task.why
        if (correct) correctCount++
        if (index === list.length - 1) {
            feedback.textContent += ' ' + (correctCount === list.length
                ? completeLesson(panel.dataset.lesson)
                : 'Попробуйте пройти все три вопроса без ошибок.')
        }
        next.disabled = false
    }

    function render() {
        const task = list[index]
        const dots = panel.querySelector('#dots')
        dots.replaceChildren()
        list.forEach((_, i) => {
            const dot = document.createElement('span')
            dot.className = i === index ? 'current' : i < index ? 'past' : ''
            dots.append(dot)
        })
        panel.querySelector('#question-number').textContent = 'Вопрос ' + (index + 1) + ' из ' + list.length
        question.textContent = task.text
        answers.replaceChildren()
        task.options.forEach((value, i) => {
            const button = document.createElement('button')
            button.textContent = value
            button.onclick = () => check(i)
            answers.append(button)
        })
        feedback.textContent = ''
        next.disabled = true
        next.textContent = index === list.length - 1 ? 'Пройти заново' : 'Следующий вопрос →'
    }

    next.onclick = () => {
        index = (index + 1) % list.length
        if (index === 0) correctCount = 0
        render()
        question.focus({preventScroll: true})
        if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
            panel.querySelector('#question-body').animate(
                [{opacity: .3, transform: 'translateY(4px)'}, {opacity: 1, transform: 'none'}],
                {duration: 210}
            )
        }
    }

    panel.querySelector('#try-example').onclick = () => {
        const example = list[index].example
        const form = document.querySelector('#settings, #graph-form')
        if (example.numbers) {
            form.querySelector('[value="manual"]').click()
            form.elements.numbers.value = example.numbers.join(', ')
            if (example.target) form.elements.target.value = example.target
            form.requestSubmit()
        } else {
            form.dispatchEvent(new CustomEvent('quiz-example', {detail: example}))
        }
        form.scrollIntoView({block: 'start'})
    }
    render()
})()
