"""Проверка чисел и массивов для уроков."""

import re


def integer(raw, label, low, high):
    text = raw.strip()
    if not re.fullmatch(r"[0-9]{1,3}", text) or not low <= int(text) <= high:
        raise ValueError(f"{label} — целое число от {low} до {high}.")
    return int(text)


def read_numbers(raw):
    text = raw.strip()
    if not re.fullmatch(r"[0-9]+(?:(?:\s*[,;]\s*|\s+)[0-9]+)*", text):
        raise ValueError("Разделите числа пробелом, запятой или точкой с запятой.")
    items = re.split(r"[,;\s]+", text)
    if not 2 <= len(items) <= 50:
        raise ValueError("Введите от 2 до 50 чисел.")
    return [integer(item, "Каждый элемент", 1, 100) for item in items]
