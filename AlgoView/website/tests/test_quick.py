from itertools import product
import unittest

from algorithms.sorting import quick_sort
from app import app


class QuickTests(unittest.TestCase):
    def test_partitions(self):
        for size in range(2, 7):
            for values in product([1, 2, 3], repeat=size):
                steps = quick_sort(values)
                expected = sorted(values)
                for step in steps:
                    order = step["order"]
                    a = [values[i] for i in order]
                    self.assertEqual(sorted(order), list(range(size)))
                    for i, fixed in enumerate(step["fixed"]):
                        if fixed:
                            self.assertEqual(a[i], expected[i])
                    if step["action"] == "partition":
                        p = values[step["pivot"]]
                        lo, hi = step["lo"], step["hi"]
                        lt, gt = step["lt"], step["gt"]
                        self.assertTrue(all(v < p for v in a[lo:lt]))
                        self.assertEqual(a[lt:gt+1], [p] * (gt-lt+1))
                        self.assertTrue(all(v > p for v in a[gt+1:hi+1]))
                self.assertEqual(a, expected)
                self.assertTrue(all(steps[-1]["fixed"]))
                self.assertEqual(steps[-1]["swaps"], sum(bool(s.get("pair")) for s in steps))

    def test_repeated_values(self):
        steps = quick_sort([7] * 50)
        self.assertEqual(steps[-1]["comparisons"], 100)
        self.assertEqual(steps[-1]["swaps"], 0)
        self.assertEqual(sum(s["action"] == "partition" for s in steps), 1)

    def test_api(self):
        client = app.test_client()
        self.assertEqual(client.get("/lesson/quick-sort/").status_code, 200)
        for order in ["random", "ascending", "descending", "few"]:
            data = client.post("/api/quick-sort", data={
                "mode": "generate", "order": order, "size": 50}).get_json()
            a = data["numbers"]
            self.assertEqual([a[i] for i in data["steps"][-1]["order"]], sorted(a))
        for invalid in ["1", "1 0", "1 101", "1 " * 51]:
            self.assertEqual(client.post("/api/quick-sort", data={
                "mode": "manual", "numbers": invalid}).status_code, 400)
