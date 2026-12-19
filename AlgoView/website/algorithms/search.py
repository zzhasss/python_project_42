"""Шаги линейного поиска для проигрывателя в браузере."""


def linear_search(numbers, target):
    """Вернуть последовательность проверок до первого совпадения."""
    steps = [{
        "state": "start",
        "index": None,
        "checks": 0,
        "line": 1,
        "message": f"Ищем число {target}. Начнём с индекса 0 и пойдём слева направо.",
    }]

    for index, value in enumerate(numbers):
        found = value == target
        if found:
            state = "found"
            line = 4
            message = f"{value} = {target}. Первое совпадение на позиции {index + 1}, индекс {index}."
        elif index == len(numbers) - 1:
            state = "missing"
            line = 5
            message = f"{value} ≠ {target}. Это последний элемент. Числа {target} в массиве нет."
        else:
            state = "checked"
            line = 3
            message = f"{value} ≠ {target}. Переходим к следующему индексу — {index + 1}."

        steps.append({
            "state": state,
            "index": index,
            "checks": index + 1,
            "line": line,
            "message": message,
        })
        if found:
            break

    return steps


def binary_search(numbers, target):
    """Поиск в неубывающем массиве. Проверку и сужение показываем отдельно."""
    left, right = 0, len(numbers) - 1
    checks = 0
    steps = []

    def record(state, line, message, index=None):
        steps.append({
            "state": state, "line": line, "message": message,
            "left": left, "right": right, "index": index, "checks": checks,
        })

    record("start", 2, "Скобки отмечают границы поиска. Какой индекс окажется посередине?")
    while left <= right:
        mid = (left + right) // 2
        value = numbers[mid]
        checks += 1
        if value == target:
            record("found", 6, f"{value} = {target}. Число найдено по индексу {mid}.", mid)
            return steps
        if value < target:
            record("probe", 7, f"{value} < {target}. Слева от середины все числа тоже меньше цели.", mid)
            left = mid + 1
            line = 8
            change = f"Левая граница сдвигается на индекс {left}."
        else:
            record("probe", 7, f"{value} > {target}. Справа от середины все числа тоже больше цели.", mid)
            right = mid - 1
            line = 10
            change = f"Правая граница сдвигается на индекс {right}."
        if left <= right:
            record("narrow", line, change + " Найдите новую середину.")

    record("missing", 11, f"Границы пересеклись. Числа {target} в массиве нет. Возвращаем −1.")
    return steps
