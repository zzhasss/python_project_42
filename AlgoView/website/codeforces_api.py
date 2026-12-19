"""Один запрос на все уроки. При ошибке оставляем предыдущую подборку."""
import json
from time import time
from http.client import HTTPException
from urllib.request import Request, urlopen

from models import Problem, db

API_URL = "https://codeforces.com/api/problemset.problems?lang=ru"


def download_problems():
    request = Request(API_URL, headers={"User-Agent": "AlgoView/1.0"})
    try:
        with urlopen(request, timeout=10) as response:
            payload = json.load(response)
        if payload["status"] == "OK":
            result = payload["result"]
            rows = result["problems"]
            stats = result["problemStatistics"]
            if isinstance(rows, list) and rows and isinstance(stats, list):
                return merge_statistics(rows, stats)
    except (OSError, HTTPException, ValueError, KeyError, TypeError) as error:
        raise RuntimeError("Не удалось получить каталог Codeforces.") from error
    raise RuntimeError("В ответе Codeforces нет задач.")


def merge_statistics(rows, statistics):
    """Порядок двух списков может различаться. Сопоставляем записи по коду."""
    solved = {}
    for item in statistics:
        if not isinstance(item, dict):
            continue
        count = item.get("solvedCount")
        if type(count) is int and count >= 0 and type(item.get("contestId")) is int and isinstance(item.get("index"), str):
            solved[item["contestId"], item["index"]] = count

    merged = []
    for row in rows:
        if not isinstance(row, dict):
            continue
        contest, index = row.get("contestId"), row.get("index")
        if type(contest) is int and isinstance(index, str) and (contest, index) in solved:
            merged.append(dict(row, solvedCount=solved[contest, index]))
    return merged


def refresh_problems():
    # Тег sortings не гарантирует конкретный метод. Связи с уроками
    # отобраны вручную, а названия, рейтинги и теги приходят из API.
    rows = download_problems()
    catalog = {str(row.get("contestId")) + str(row.get("index")): row
               for row in rows if isinstance(row, dict)}
    synced_at = int(time())
    count = 0
    for problem in db.session.scalars(db.select(Problem)):
        item = catalog.get(problem.code)
        if not item:
            continue
        name, rating, tags = item.get("name"), item.get("rating"), item.get("tags")
        if not isinstance(name, str) or not name.strip() or type(rating) is not int:
            continue
        if not isinstance(tags, list) or not all(isinstance(t, str) for t in tags):
            continue
        solved = item.get("solvedCount")
        if type(solved) is not int or solved < 0:
            continue
        problem.solved_count = solved
        problem.synced_at = synced_at
        problem.name = name.strip()
        problem.rating = rating
        problem.tags = tags
        count += 1
    if not count:
        raise RuntimeError("Codeforces не вернул данные выбранных задач.")
    db.session.commit()
    return count
