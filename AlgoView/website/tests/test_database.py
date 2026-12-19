"""Проверка ORM и обмена с Codeforces без реальных запросов."""
import unittest
from unittest.mock import patch

from flask import Flask

from app import app
from codeforces_api import refresh_problems
from models import Category, Lesson, Question, Problem, db, initialize


class DatabaseTests(unittest.TestCase):
    def setUp(self):
        # Изменения в тестах не попадают в базу работающего сайта.
        test_app = Flask(__name__)
        test_app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///:memory:"
        db.init_app(test_app)
        context = test_app.app_context()
        context.push()
        self.addCleanup(context.pop)
        initialize()

    def test_seed_and_relations(self):
        initialize()
        for model, count in [(Category, 3), (Lesson, 7), (Question, 21), (Problem, 63)]:
            self.assertEqual(db.session.scalar(db.select(db.func.count()).select_from(model)), count)
        for lesson in db.session.scalars(db.select(Lesson)):
            self.assertEqual(len(lesson.problems), 9)
            self.assertEqual(len(lesson.questions), 3)
            for question in lesson.questions:
                self.assertIn(question.answer, range(len(question.options)))

    def test_update_preserves_previous_tasks(self):
        db.session.execute(db.delete(Problem).where(Problem.position >= 3))
        db.session.get(Problem, "474B").name = "Сохранённое название"
        db.session.commit()
        initialize()
        initialize()
        self.assertEqual(db.session.get(Problem, "474B").name, "Сохранённое название")
        for lesson in db.session.scalars(db.select(Lesson)):
            self.assertEqual([p.position for p in lesson.problems], list(range(9)))
            self.assertTrue(all(p.hint and p.url for p in lesson.problems))

    @patch("codeforces_api.download_problems")
    def test_refresh(self, download):
        download.return_value = [dict(contestId=474, index="B", name="Новое имя",
                                      tags=["binary search"], rating=1300, solvedCount=125)]
        self.assertEqual(refresh_problems(), 1)
        db.session.remove()
        self.assertEqual(db.session.get(Problem, "474B").name, "Новое имя")
        self.assertEqual(db.session.get(Problem, "474B").rating, 1300)

    @patch("codeforces_api.urlopen", side_effect=TimeoutError)
    def test_timeout_keeps_saved_problems(self, urlopen):
        with self.assertRaises(RuntimeError):
            refresh_problems()
        self.assertEqual(len(db.session.get(Lesson, "dfs").problems), 9)

    @patch("codeforces_api.download_problems", return_value=[None, {}])
    def test_bad_catalog(self, download):
        with self.assertRaises(RuntimeError):
            refresh_problems()
        self.assertEqual(db.session.get(Problem, "474B").name, "Черви")


    @patch("codeforces_api.urlopen")
    def test_statistics_match_by_code(self, urlopen):
        import json
        from io import BytesIO
        rows = [dict(contestId=263, index="A", rating=800, name="Матрица",
                     tags=["implementation", "new tag"]),
                dict(contestId=474, index="B", rating=1200, name="Черви", tags=[])]
        stats = [dict(contestId=474, index="B", solvedCount=77),
                 dict(contestId=263, index="A", solvedCount=0)]
        payload = dict(status="OK", result=dict(problems=rows, problemStatistics=stats))
        urlopen.return_value = BytesIO(json.dumps(payload).encode())
        self.assertEqual(refresh_problems(), 2)
        db.session.remove()
        task = db.session.get(Problem, "263A")
        self.assertEqual(task.solved_count, 0)
        self.assertEqual(task.tag_names, ["Реализация", "new tag"])
        self.assertTrue(task.synced_at)
        self.assertEqual(db.session.get(Problem, "474B").solved_count, 77)

    @patch("codeforces_api.download_problems")
    def test_invalid_count_keeps_old_value(self, download):
        task = db.session.get(Problem, "263A")
        previous = task.solved_count, task.synced_at
        download.return_value = [dict(contestId=263, index="A", rating=800,
                                      name="Матрица", tags=[], solvedCount=-1)]
        with self.assertRaises(RuntimeError):
            refresh_problems()
        self.assertEqual((task.solved_count, task.synced_at), previous)

    def test_sqlite_upgrade(self):
        from sqlalchemy import text
        db.session.execute(text("ALTER TABLE problems DROP COLUMN synced_at"))
        db.session.execute(text("ALTER TABLE problems DROP COLUMN solved_count"))
        db.session.commit()
        initialize()
        initialize()
        task = db.session.get(Problem, "263A")
        self.assertIsNone(task.solved_count)
        self.assertEqual(task.lesson_slug, "linear-search")


class WebsiteTests(unittest.TestCase):
    def test_offline_page_and_rate_limit(self):
        client = app.test_client()
        with patch("app.next_sync", 0), patch("app.refresh_problems", side_effect=RuntimeError) as sync:
            self.assertEqual(client.post("/api/codeforces/refresh").json["status"], "offline")
            self.assertEqual(client.post("/api/codeforces/refresh").json["status"], "cached")
            sync.assert_called_once()
        page = client.get("/lesson/binary-search/").get_data(as_text=True)
        self.assertEqual(page.count('class="problem-row"'), 9)
        self.assertIn("codeforces.com/problemset/problem/474/B", page)
