"""Генерация примеров с заданным положением первого совпадения."""

import random


def generate_array(size, target, position):
    positions = {
        "first": 0,
        "middle": (size - 1) // 2,
        "last": size - 1,
        "random": random.randrange(size),
        "absent": None,
    }
    if position not in positions:
        raise ValueError("Выберите положение искомого числа.")

    # Исключаем случайное совпадение до выбранной позиции.
    choices = [value for value in range(1, 101) if value != target]
    numbers = random.choices(choices, k=size)
    index = positions[position]
    if index is not None:
        numbers[index] = target
    return numbers


def generate_sorted_array(size, target, position):
    """Уникальные числа позволяют заранее задать наличие цели."""
    if position not in ("present", "absent"):
        raise ValueError("Укажите, должно ли число быть в массиве.")
    choices = [x for x in range(1, 101) if x != target]
    if position == "present":
        return sorted(random.sample(choices, size - 1) + [target])
    return sorted(random.sample(choices, size))


def generate_sort_input(size, order):
    """Генератор массивов для уроков сортировки."""
    if order == "few":
        return random.choices([2, 4, 6, 8], k=size)
    values = random.sample(range(1, 101), size)
    if order == "random":
        return values
    if order in ("ascending", "descending"):
        return sorted(values, reverse=order == "descending")
    raise ValueError("Выберите порядок элементов.")
