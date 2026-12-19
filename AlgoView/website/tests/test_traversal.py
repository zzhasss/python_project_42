import unittest

from algorithms.traversal import bfs, dfs
from utils.graphs import make_graph
from app import app


class TraversalTests(unittest.TestCase):
    def test_default_tree(self):
        graph, edges, start, _ = make_graph({})
        self.assertEqual(len(edges), 6)
        self.assertEqual(bfs(graph, start)[-1]["order"], [1, 2, 3, 4, 5, 6, 7])
        self.assertEqual(dfs(graph, start)[-1]["order"], [1, 2, 4, 5, 3, 6, 7])
        self.assertEqual([s["distance"] for s in bfs(graph, start) if s["line"] == 5],
                         [0, 1, 1, 2, 2, 2, 2])

    def test_all_shapes(self):
        for kind in ("tree", "path", "grid", "cycle", "star", "random"):
            for n in range(3, 21):
                graph, edges, _, _ = make_graph({"size": str(n), "kind": kind})
                for neighbours in graph.values():
                    self.assertEqual(neighbours, sorted(set(neighbours)))
                for method in (bfs, dfs):
                    for start in [1, n]:
                        steps = method(graph, start)
                        last = steps[-1]
                        self.assertEqual(last["scans"], 2 * len(edges))
                        self.assertEqual(last["order"][0], start)
                        self.assertEqual(sorted(last["order"]), list(range(1, n + 1)))
                        self.assertEqual(sorted(last["finished"]), list(range(1, n + 1)))
                        self.assertEqual(len(last["links"]), n - 1)
                        for s in steps:
                            self.assertEqual(len(s["pending"]), len(set(s["pending"])))
                            if method == dfs and s["pending"]:
                                self.assertEqual(s["pending"][-1], s["current"])
                                for a, b in zip(s["pending"], s["pending"][1:]):
                                    self.assertIn(b, graph[a])

    def test_disconnected(self):
        graph, _, _, _ = make_graph({"size": "5", "edges": "1-2,2-3,3-1,2-1"})
        for method in (bfs, dfs):
            self.assertEqual(method(graph, 1)[-1]["scans"], 6)
            self.assertEqual(method(graph, 4)[-1]["order"], [4])

    def test_api(self):
        client = app.test_client()
        for method in ("bfs", "dfs"):
            self.assertEqual(client.get("/lesson/" + method + "/").status_code, 200)
            url = "/api/traversal/" + method
            data = client.post(url, data={"edges": "", "start": "3"}).get_json()
            self.assertEqual(data["steps"][-1]["order"], [3])
            for bad in [{"size":"2"}, {"size":"21"}, {"kind":"xxx"}, {"start":"9"},
                        {"edges":"1-1"}, {"edges":"1-8"}, {"edges":"1-2,3"}]:
                self.assertEqual(client.post(url, data=bad).status_code, 400)
