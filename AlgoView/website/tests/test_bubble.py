import unittest
from itertools import product

from algorithms.sorting import bubble_sort
from app import app


class BubbleTests(unittest.TestCase):
    def test_reference(self):
        steps = bubble_sort([2, 8, 3, 5, 9])
        self.assertEqual(steps[2]["index"], 1)
        self.assertEqual(steps[3]["values"], [2, 3, 8, 5, 9])
        self.assertEqual(steps[-1]["comparisons"], 10)
        self.assertEqual(steps[-1]["swaps"], 2)

    def test_steps(self):
        for n in range(2, 7):
            for values in product([1, 2, 3], repeat=n):
                a = list(values)
                steps = bubble_sort(a)
                self.assertEqual(a, list(values))
                self.assertEqual(steps[-1]["values"], sorted(a))
                self.assertEqual(steps[-1]["comparisons"], n * (n - 1) // 2)
                for before, after in zip(steps, steps[1:]):
                    if after["action"] == "swap":
                        i = after["index"]
                        self.assertGreater(a[i], a[i+1])
                        a[i], a[i+1] = a[i+1], a[i]
                    self.assertEqual(a, after["values"])
                    boundary = n - after["fixed"]
                    self.assertEqual(a[boundary:], sorted(a)[boundary:])

    def test_inputs(self):
        client = app.test_client()
        self.assertEqual(client.get("/lesson/bubble-sort/").status_code, 200)
        for order in ["random", "ascending", "descending", "few"]:
            data = client.post("/api/bubble-sort", data={
                "mode": "generate", "size": 50, "order": order}).get_json()
            last = data["steps"][-1]
            self.assertEqual(last["comparisons"], 1225)
            if order == "ascending":
                self.assertEqual(last["swaps"], 0)
            if order == "descending":
                self.assertEqual(last["swaps"], 1225)
        for raw in ["1", "2 0", "1 101", "1 " * 51]:
            response = client.post("/api/bubble-sort", data={"mode": "manual", "numbers": raw})
            self.assertEqual(response.status_code, 400)
