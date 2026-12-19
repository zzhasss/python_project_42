"""Простые неориентированные графы. Нумерация вершин начинается с единицы."""
from math import ceil, sqrt
from random import choice, sample
from utils.validators import integer


def make_graph(form):
    kind = form.get("kind", "tree")
    n = integer(form.get("size", "7"), "Число вершин", 3, 20)
    start = integer(form.get("start", "1"), "Начальная вершина", 1, n)
    if kind not in ("tree", "star", "cycle", "path", "grid", "random"):
        raise ValueError("Неизвестный вид графа.")

    # При смене алгоритма или старта сохраняем точный список рёбер.
    if "edges" in form:
        edges = set()
        raw = form["edges"]
        if len(raw) > 1200:
            raise ValueError("Слишком длинный список рёбер.")
        for item in raw.split(",") if raw else []:
            pair = item.split("-")
            if len(pair) != 2:
                raise ValueError("Ожидается пара номеров вершин.")
            a, b = sorted(integer(s, "Вершина", 1, n) for s in pair)
            if a == b:
                raise ValueError("Выберите две разные вершины.")
            edges.add((a, b))
    elif kind == "tree":
        edges = {(v // 2, v) for v in range(2, n + 1)}
    elif kind == "star":
        edges = {(1, v) for v in range(2, n + 1)}
    elif kind in ("path", "cycle"):
        edges = {(v, v + 1) for v in range(1, n)}
        if kind == "cycle":
            edges.add((1, n))
    elif kind == "grid":
        width = ceil(sqrt(n))
        edges = {(v, v + 1) for v in range(1, n) if v % width}
        edges.update((v, v + width) for v in range(1, n - width + 1))
    else:
        # Сначала строим связное дерево, затем добавляем несколько рёбер.
        edges = {(choice(range(1, v)), v) for v in range(2, n + 1)}
        extra = [(a, b) for a in range(1, n) for b in range(a + 1, n + 1)
                 if (a, b) not in edges]
        edges.update(sample(extra, min(n // 4, len(extra))))

    graph = {v: [] for v in range(1, n + 1)}
    for a, b in sorted(edges):
        graph[a].append(b)
        graph[b].append(a)
    return graph, sorted(edges), start, kind
