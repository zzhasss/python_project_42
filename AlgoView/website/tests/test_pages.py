"""Проверки страниц и связи между каталогом и уроками."""
import unittest
from pathlib import Path
from urllib.parse import urlsplit
import re

from app import app
from models import read_content


class PageTests(unittest.TestCase):
    def setUp(self):
        self.client = app.test_client()

    def test_lesson_pages(self):
        catalog = self.client.get('/algorithms/').get_data(as_text=True)
        lessons = [item for group in read_content("lessons.json") for item in group["lessons"]]
        for lesson in lessons:
            slug = lesson["slug"]
            with self.subTest(slug=slug):
                self.assertIn(f'data-progress="{slug}"', catalog)
                page = self.client.get(f'/lesson/{slug}/')
                self.assertEqual(page.status_code, 200)
                html = page.get_data(as_text=True)
                for key in ('time_note', 'space_note', 'application'):
                    self.assertTrue(lesson[key])
                    self.assertIn(lesson[key], html)
                for element in ('play', 'previous', 'next', 'speed', 'timeline', 'practice'):
                    self.assertEqual(html.count(f'id="{element}"'), 1)
                self.assertNotRegex(html, r'<summary>\s*</summary>')
                assets = re.findall(r'(?:src|href)="(/static/[^"]+)"', html)
                for asset in assets:
                    path = urlsplit(asset).path.removeprefix('/static/')
                    self.assertTrue((Path(app.static_folder) / path).is_file(), path)

    def test_unknown_lesson(self):
        self.assertEqual(self.client.get('/lesson/unknown/').status_code, 404)
