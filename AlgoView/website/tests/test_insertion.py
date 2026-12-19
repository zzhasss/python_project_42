import unittest
from itertools import product

from algorithms.sorting import insertion_sort
from app import app


class InsertionTests(unittest.TestCase):
    def test_examples(self):
        for a, expected in [
            ([2, 5, 8, 3, 6], (7, 3, 4)),
            ([2, 4, 7, 4], (4, 1, 3)),
            ([1, 2, 3, 4], (3, 0, 3)),
            ([4, 4], (1, 0, 1)),
        ]:
            last = insertion_sort(a)[-1]
            self.assertEqual((last["comparisons"], last["shifts"], last["inserts"]), expected)

    def test_stability_and_counters(self):
        for n in range(2, 7):
            for values in product([1, 2, 3], repeat=n):
                expected = sorted(range(n), key=lambda i: values[i])
                steps = insertion_sort(values)
                self.assertEqual(steps[-1]["order"], expected)
                counters = {"compare": 0, "shift": 0, "insert": 0}
                for step in steps:
                    action = step["action"]
                    if action in counters:
                        counters[action] += 1
                    self.assertEqual(step["comparisons"], counters["compare"])
                    self.assertEqual(step["shifts"], counters["shift"])
                    self.assertEqual(step["inserts"], counters["insert"])
                    self.assertEqual(sorted(step["order"]), list(range(n)))
                    if step["gap"] is not None:
                        self.assertEqual(step["order"][step["gap"]], step["inserts"] + 1)

    def test_endpoint(self):
        client = app.test_client()
        self.assertEqual(client.get("/lesson/insertion-sort/").status_code, 200)
        for raw in ["1", "2 0", "1 101", "1 " * 51]:
            response = client.post("/api/insertion-sort", data={"mode": "manual", "numbers": raw})
            self.assertEqual(response.status_code, 400)
        for order in ["random", "ascending", "descending", "few"]:
            data = client.post("/api/insertion-sort", data={
                "mode": "generate", "size": 50, "order": order}).get_json()
            last = data["steps"][-1]
            self.assertEqual([data["numbers"][i] for i in last["order"]], sorted(data["numbers"]))
            if order == "ascending":
                self.assertEqual(last["shifts"], 0)
            if order == "descending":
                self.assertEqual(last["shifts"], 1225)
