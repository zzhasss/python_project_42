import unittest

from algorithms.search import binary_search
from app import app


class BinaryTests(unittest.TestCase):
    def test_reference(self):
        steps = binary_search([1, 3, 5, 7, 9, 11, 13], 11)
        self.assertEqual([s["checks"] for s in steps], [0, 1, 1, 2])
        self.assertEqual([s["index"] for s in steps], [None, 3, None, 5])
        self.assertEqual((steps[2]["left"], steps[2]["right"]), (4, 6))

    def test_every_size(self):
        for size in range(2, 51):
            numbers = list(range(2, 2 * size + 1, 2))
            for target in range(1, 101):
                result = binary_search(numbers, target)[-1]
                self.assertLessEqual(result["checks"], size.bit_length())
                if target in numbers:
                    self.assertEqual(result["index"], numbers.index(target))
                else:
                    self.assertEqual(result["state"], "missing")
                    self.assertGreater(result["left"], result["right"])

    def test_manual(self):
        client = app.test_client()
        for numbers, status in [("3 1 4", 400), ("1 3 3 4", 200)]:
            response = client.post("/api/binary-search", data={
                "mode": "manual", "numbers": numbers, "target": "3"})
            self.assertEqual(response.status_code, status)
            if status == 200:
                self.assertEqual(response.get_json()["steps"][-1]["state"], "found")

    def test_generated(self):
        client = app.test_client()
        for position in ("present", "absent"):
            for target in (1, 100):
                data = client.post("/api/binary-search", data={
                    "mode": "generate", "size": 50, "position": position,
                    "target": target}).get_json()
                self.assertEqual(data["numbers"], sorted(data["numbers"]))
                self.assertEqual(target in data["numbers"], position == "present")
