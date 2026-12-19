"""Запуск из папки website: python -m unittest discover -s tests."""

import unittest

from app import app
from algorithms.search import linear_search


class SearchTests(unittest.TestCase):
    def setUp(self):
        self.client = app.test_client()

    def test_first_match(self):
        steps = linear_search([6, 4, 8, 4, 2], 4)
        self.assertEqual([step["state"] for step in steps], ["start", "checked", "found"])
        self.assertEqual(steps[-1]["index"], 1)
        self.assertEqual(steps[-1]["checks"], 2)

    def test_generated_position(self):
        for size in (2, 7, 8, 50):
            positions = {"first": 0, "middle": (size - 1) // 2, "last": size - 1}
            for position in ("first", "middle", "last", "random", "absent"):
                with self.subTest(size=size, position=position):
                    response = self.client.post("/api/linear-search", data={
                        "mode": "generate", "size": size, "target": 100, "position": position,
                    })
                    data = response.get_json()
                    self.assertEqual(len(data["numbers"]), size)
                    last = data["steps"][-1]
                    if position == "absent":
                        self.assertNotIn(100, data["numbers"])
                        self.assertEqual(last["state"], "missing")
                        self.assertEqual(last["checks"], size)
                    else:
                        index = data["numbers"].index(100)
                        if position in positions:
                            self.assertEqual(index, positions[position])
                        self.assertEqual(last["index"], index)
                        self.assertEqual(last["state"], "found")

    def test_manual_input(self):
        response = self.client.post("/api/linear-search", data={
            "mode": "manual", "numbers": "1, 2; 7 9", "target": "7",
        })
        self.assertEqual(response.get_json()["numbers"], [1, 2, 7, 9])

    def test_invalid_input(self):
        for raw in ("", "1", "1, ,2", "0 1", "1 101", "1 2.5", "1 x", "2 " * 51):
            with self.subTest(numbers=raw):
                response = self.client.post("/api/linear-search", data={
                    "mode": "manual", "numbers": raw, "target": "1",
                })
                self.assertEqual(response.status_code, 400)
                self.assertIn("error", response.get_json())
