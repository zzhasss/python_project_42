"""Снимки обхода для перемотки. order хранит порядок первого обнаружения."""
from collections import deque


class History:
    def __init__(self):
        self.steps = []
        self.order = []
        self.finished = []
        self.links = []
        self.scans = 0

    def save(self, line, text, pending, current=None, edge=None, distance=None):
        if edge:
            self.scans += 1
        self.steps.append({
            "line": line, "message": text, "pending": list(pending),
            "current": current, "edge": edge, "scans": self.scans,
            "order": self.order.copy(), "finished": self.finished.copy(),
            "links": self.links.copy(), "distance": distance,
        })

    def result(self, graph):
        count = len(self.order)
        text = f"Обход завершён. Посещено {count} из {len(graph)} вершин."
        if count < len(graph):
            text += " Остальные вершины недостижимы из выбранной."
        self.save(0, text, [])
        return self.steps


def bfs(graph, start):
    history = History()
    queue = deque([start])
    distance = {start: 0}
    history.order.append(start)
    history.save(3, f"Добавляем вершину {start} в очередь. Расстояние до неё равно нулю.", queue)
    while queue:
        v = queue.popleft()
        d = distance[v]
        history.save(5, f"Берём {v} из начала очереди. Расстояние от старта — {d}.", queue, v, distance=d)
        for u in graph[v]:
            if u in distance:
                line = 7
                text = f"{v} → {u}. Вершину {u} уже обнаружили, пропускаем."
            else:
                distance[u] = d + 1
                queue.append(u)
                history.order.append(u)
                history.links.append((v, u))
                line = 9
                text = f"{v} → {u}. Добавляем {u} в конец очереди. Расстояние до неё — {d + 1}."
            history.save(line, text, queue, v, (v, u), d)
        history.finished.append(v)
        history.save(4, f"Все соседи вершины {v} проверены.", queue)
    return history.result(graph)


def dfs(graph, start):
    history = History()
    seen = set()
    stack = []

    def visit(v, parent=None):
        seen.add(v)
        stack.append(v)
        history.order.append(v)
        edge = None
        if parent is not None:
            edge = (parent, v)
            history.links.append(edge)
        history.save(3, f"Входим в вершину {v}. Добавляем её на вершину стека.", stack, v, edge)
        for u in graph[v]:
            if u in seen:
                history.save(5, f"{v} → {u}. Вершину {u} уже обнаружили, пропускаем.", stack, v, (v, u))
            else:
                visit(u, v)
        stack.pop()
        history.finished.append(v)
        target = stack[-1] if stack else None
        text = f"Снимаем {v} со стека."
        if stack:
            text += f" Возвращаемся к вершине {target}."
        history.save(7, text, stack, target)

    visit(start)
    return history.result(graph)
