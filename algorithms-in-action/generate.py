"""Генерация данных для проекта"""
import csv, random, time
from collections import deque

random.seed(42)

# входные данные
def make_array(kind, n):
    a = [random.randint(1, 99) for _ in range(n)]
    if kind == "sorted": a.sort()
    if kind == "reversed": a.sort(reverse=True)
    if kind == "nearly_sorted":
        a.sort()
        for _ in range(max(1, n // 10)):
            i, j = random.randrange(n), random.randrange(n)
            a[i], a[j] = a[j], a[i]
    if kind == "few_unique": a = [random.choice([10, 20, 30, 40, 50]) for _ in range(n)]
    return a

def make_graph(kind, n):
    if kind == "path": return [(i, i + 1) for i in range(n - 1)]
    if kind == "cycle": return [(i, (i + 1) % n) for i in range(n)]
    if kind == "star": return [(0, i) for i in range(1, n)]
    if kind == "tree": return [((i - 1) // 2, i) for i in range(1, n)]
    if kind == "grid":
        k = int(n ** 0.5)
        return [(r * k + c, r * k + c + 1) for r in range(k) for c in range(k - 1)] + \
               [(r * k + c, (r + 1) * k + c) for r in range(k - 1) for c in range(k)]
    if kind == "random":
        edges = {(random.randrange(i), i) for i in range(1, n)}
        while len(edges) < 2 * n:
            u, v = sorted(random.sample(range(n), 2))
            edges.add((u, v))
        return sorted(edges)

# алгоритмы для числа операций (нужно для последующего анализа)
def bubble_sort(a):
    a, ops = a[:], 0
    for i in range(len(a) - 1):
        for j in range(len(a) - 1 - i):
            ops += 1
            if a[j] > a[j + 1]: a[j], a[j + 1] = a[j + 1], a[j]
    return ops

def insertion_sort(a):
    a, ops = a[:], 0
    for i in range(1, len(a)):
        key, j = a[i], i - 1
        while j >= 0:
            ops += 1
            if a[j] <= key: break
            a[j + 1] = a[j]; j -= 1
        a[j + 1] = key
    return ops

def quick_sort(a):
    a, ops, stack = a[:], 0, [(0, len(a) - 1)]
    while stack:
        lo, hi = stack.pop()
        if lo >= hi: continue
        p, i = a[hi], lo
        for j in range(lo, hi):
            ops += 1
            if a[j] < p: a[i], a[j] = a[j], a[i]; i += 1
        a[i], a[hi] = a[hi], a[i]
        stack += [(lo, i - 1), (i + 1, hi)]
    return ops

def linear_search(a, x):
    for i, v in enumerate(a):
        if v == x: return i + 1
    return len(a)

def binary_search(a, x):
    lo, hi, ops = 0, len(a) - 1, 0
    while lo <= hi:
        mid = (lo + hi) // 2; ops += 1
        if a[mid] == x: break
        if a[mid] < x: lo = mid + 1
        else: hi = mid - 1
    return ops

def traverse(edges, n, bfs):
    adj = {i: [] for i in range(n)}
    for u, v in edges: adj[u].append(v); adj[v].append(u)
    seen, frontier, ops = {0}, deque([0]), 0
    while frontier:
        u = frontier.popleft() if bfs else frontier.pop()
        for v in adj[u]:
            ops += 1
            if v not in seen: seen.add(v); frontier.append(v)
    return ops

def measure(fn, *args):
    t = time.perf_counter()
    ops = fn(*args)
    return ops, round((time.perf_counter() - t) * 1000, 3)

def save(name, header, rows):
    with open(name, "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f); w.writerow(header); w.writerows(rows)
    print(name, len(rows), "строк")

ARRAY_TYPES = ["random", "sorted", "reversed", "nearly_sorted", "few_unique"]
GRAPH_TYPES = ["path", "cycle", "star", "tree", "grid", "random"]

# 1. arrays.csv
rows = []
for kind in ARRAY_TYPES:
    for n in [10, 20, 50]:
        rows.append([f"{kind}_{n}", kind, n, " ".join(map(str, make_array(kind, n)))])
save("arrays.csv", ["id", "type", "size", "values"], rows)

# 2. graphs.csv
rows = []
for kind in GRAPH_TYPES:
    for n in [9, 16]:
        e = make_graph(kind, n)
        rows.append([f"{kind}_{n}", kind, n, len(e), " ".join(f"{u}-{v}" for u, v in e)])
save("graphs.csv", ["id", "type", "nodes", "edges_count", "edges"], rows)

# 3. runs.csv
rows = []
for kind in ARRAY_TYPES:
    for n in [10, 50, 100, 500, 1000]:
        a = make_array(kind, n)
        for name, fn in [("bubble_sort", bubble_sort), ("insertion_sort", insertion_sort), ("quick_sort", quick_sort)]:
            rows.append([name, kind, n, *measure(fn, a)])
for n in [10, 100, 1000, 10000]:
    a = list(range(1, n + 1))
    for case, x in [("first", 1), ("middle", n // 2), ("last", n), ("absent", n + 1)]:
        for name, fn in [("linear_search", linear_search), ("binary_search", binary_search)]:
            rows.append([name, case, n, *measure(fn, a, x)])
for kind in GRAPH_TYPES:
    for n in [16, 100, 400]:
        e = make_graph(kind, n)
        for name, flag in [("bfs", True), ("dfs", False)]:
            rows.append([name, kind, n, *measure(traverse, e, n, flag)])
save("runs.csv", ["algorithm", "input_type", "size", "operations", "time_ms"], rows)
