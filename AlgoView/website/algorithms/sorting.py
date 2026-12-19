"""Шаги классической пузырьковой сортировки для визуализатора."""


def bubble_sort(numbers):
    a = numbers.copy()
    steps = []
    comparisons = swaps = 0

    def record(action, line, index=None):
        steps.append({
            "action": action, "line": line, "index": index,
            "values": a.copy(), "fixed": fixed, "pass": turn,
            "comparisons": comparisons, "swaps": swaps,
        })

    turn = fixed = 0
    record("start", 1)
    for end in range(len(a) - 1, 0, -1):
        turn += 1
        for i in range(end):
            comparisons += 1
            record("compare", 4, i)
            if a[i] > a[i + 1]:
                a[i], a[i + 1] = a[i + 1], a[i]
                swaps += 1
                record("swap", 5, i)
        fixed += 1
        if end > 1:
            record("pass", 2, end)

    fixed = len(a)
    record("done", 8)
    return steps


def insertion_sort(numbers):
    """Сортируем индексы карт, чтобы одинаковые числа сохраняли свои масти."""
    order = list(range(len(numbers)))
    steps = []
    comparisons = shifts = inserts = 0

    def record(action, line, gap=None, message=""):
        # При поднятой карте её индекс хранится на месте свободной ячейки.
        steps.append({
            "action": action, "line": line, "order": order.copy(),
            "gap": gap, "comparisons": comparisons, "shifts": shifts,
            "inserts": inserts, "message": message,
        })

    record("start", 1, message="Первая карта уже образует упорядоченную часть. Начнём со второй.")
    for i in range(1, len(order)):
        card = order[i]
        key = numbers[card]
        j = i
        record("lift", 3, j, f"Поднимаем карту {key}. Куда она встанет среди карт слева?")
        while j > 0:
            neighbour = numbers[order[j - 1]]
            comparisons += 1
            if neighbour <= key:
                sign = "=" if neighbour == key else "<"
                record("compare", 5, j, f"{neighbour} {sign} {key}. Вставим карту справа от {neighbour}.")
                break
            record("compare", 5, j, f"{neighbour} > {key}. Нужно сдвинуть карту {neighbour} вправо.")
            order[j] = order[j - 1]
            shifts += 1
            j -= 1
            order[j] = card
            hint = "Дошли до начала ряда." if j == 0 else "Проверим следующую карту слева."
            record("shift", 6, j, f"Сдвинули {neighbour} на одно место вправо. {hint}")
        inserts += 1
        record("insert", 8, message=f"Карта {key} на позиции {j + 1}. Первые {i + 1} карт упорядочены.")

    record("done", 9, message="Готово! Карты расположены по возрастанию. Равные числа сохранили свой порядок.")
    return steps


def quick_sort(numbers):
    """Три зоны и непроверенный участок. Индексы различают одинаковые кубики."""
    order = list(range(len(numbers)))
    fixed = [False] * len(order)
    steps = []
    comparisons = swaps = 0

    def split(lo, hi, depth):
        nonlocal comparisons, swaps
        if lo > hi:
            return

        pivot_id = order[(lo + hi) // 2]
        pivot = numbers[pivot_id]
        lt = i = lo
        gt = hi

        def record(action, line, message, pair=None):
            steps.append({
                "order": order.copy(), "fixed": fixed.copy(), "action": action,
                "lo": lo, "hi": hi, "lt": lt, "i": i, "gt": gt,
                "pivot": pivot_id, "pair": pair, "depth": depth,
                "comparisons": comparisons, "swaps": swaps,
                "line": line, "message": message,
            })

        if lo == hi:
            fixed[lo] = True
            record("single", 2, f"В участке одно число — {pivot}. Оно уже на своём месте.")
            return

        record("pivot", 3, f"Выбираем опору {pivot} из середины участка. Начинаем проверку слева.")
        while i <= gt:
            value = numbers[order[i]]
            comparisons += 1
            if value < pivot:
                record("compare", 6, f"{value} < {pivot}. Отправляем число в левую группу.")
                pair = None
                if lt != i:
                    pair = [lt, i]
                    order[lt], order[i] = order[i], order[lt]
                    swaps += 1
                lt += 1
                i += 1
                record("move", 7, f"{value} в левой группе. Сдвигаем lt и i вправо.", pair)
            else:
                comparisons += 1
                if value > pivot:
                    record("compare", 10, f"{value} > {pivot}. Переносим число к правой границе.")
                    pair = None
                    if i != gt:
                        pair = [i, gt]
                        order[i], order[gt] = order[gt], order[i]
                        swaps += 1
                    gt -= 1
                    text = "Проверим число, пришедшее на замену." if i <= gt else "Все числа проверены."
                    record("move", 11, f"{value} в правой группе. {text}", pair)
                else:
                    record("compare", 13, f"{value} = {pivot}. Оставляем число в средней группе.")
                    i += 1
                    record("move", 14, "Расширяем группу равных без обмена.")

        for pos in range(lt, gt + 1):
            fixed[pos] = True
        record("partition", 15, f"Разделение завершено. Меньше опоры — {lt-lo}, равны — {gt-lt+1}, больше — {hi-gt}.")
        split(lo, lt - 1, depth + 1)
        split(gt + 1, hi, depth + 1)

    split(0, len(order) - 1, 1)
    if steps:
        steps.append(dict(steps[-1], action="done", line=17, depth=0, lo=0,
                          hi=len(order)-1, message="Готово! Все числа стоят по возрастанию."))
    return steps
