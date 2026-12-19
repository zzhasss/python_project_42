"""Запуск сайта AlgoView и маршруты Flask. 1""" 

import os
from threading import Lock
from time import monotonic

import click

from flask import Flask, abort, jsonify, render_template, request

from codeforces_api import refresh_problems
from models import Category, Lesson, Problem, db, initialize
from algorithms.traversal import bfs, dfs
from utils.graphs import make_graph
from algorithms.search import binary_search, linear_search
from algorithms.sorting import bubble_sort, insertion_sort, quick_sort
from utils.generators import generate_array, generate_sorted_array, generate_sort_input
from utils.validators import integer, read_numbers

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 64 * 1024

app.config["SQLALCHEMY_DATABASE_URI"] = os.environ.get(
    "ALGOVIEW_DATABASE", "sqlite:///algoview.db"
)
db.init_app(app)
with app.app_context():
    initialize()


def get_categories():
    return db.session.scalars(db.select(Category).order_by(Category.position)).all()


@app.get("/")
def home():
    return render_template("index.html", categories=get_categories())


@app.get("/algorithms/")
def catalog():
    return render_template("catalog.html", categories=get_categories())


@app.get("/algorithms/<group>/")
def category_page(group):
    category = db.get_or_404(Category, group)
    return render_template("category.html", category=category)


@app.get("/lesson/<slug>/")
def lesson_page(slug):
    lesson = db.get_or_404(Lesson, slug)
    questions = [question.as_dict() for question in lesson.questions]
    return render_template("algorithm.html", category=lesson.category,
                           lesson=lesson, questions=questions)


@app.cli.command("sync-problems")
def sync_problems():
    """Обновить подборку из Codeforces вручную."""
    try:
        count = refresh_problems()
    except RuntimeError as error:
        raise click.ClickException(f"{error} Сохранённые задачи доступны.") from error
    click.echo(f"Codeforces API: данные сохранены в SQLite. Обновлено задач — {count}.")


# Интервал действует для всех уроков одного процесса Flask.
sync_lock = Lock()
next_sync = 0
last_sync_failed = False


def catalog_response(status, count=0):
    # Возвращаем и сохранённые данные, если другая вкладка успела обновить каталог.
    problems = {
        p.code: dict(name=p.name, rating=p.rating, tags=p.tag_names,
                     solved=p.solved_count, synced=p.synced_at)
        for p in db.session.scalars(db.select(Problem))
    }
    return jsonify(status=status, count=count, problems=problems,
                   offline=last_sync_failed)


@app.post("/api/codeforces/refresh")
def update_problems():
    global next_sync, last_sync_failed
    with sync_lock:
        if monotonic() < next_sync:
            return catalog_response("cached")
        next_sync = monotonic() + 3600
    try:
        count = refresh_problems()
    except RuntimeError:
        with sync_lock:
            next_sync = monotonic() + 300
            last_sync_failed = True
        return catalog_response("offline")
    last_sync_failed = False
    return catalog_response("updated", count)


@app.get("/about/")
def about():
    return render_template("about.html")


@app.post("/api/linear-search")
def search_steps():
    return prepare_search(linear_search, generate_array)


@app.post("/api/binary-search")
def binary_steps():
    return prepare_search(binary_search, generate_sorted_array)


def prepare_search(search, generate):
    form = request.form
    try:
        target = integer(form.get("target", ""), "Искомое число", 1, 100)
        mode = form.get("mode")
        if mode == "manual":
            numbers = read_numbers(form.get("numbers", ""))
            if search is binary_search and numbers != sorted(numbers):
                raise ValueError("Для бинарного поиска введите числа по возрастанию. Повторы допустимы.")
        elif mode == "generate":
            size = integer(form.get("size", ""), "Размер массива", 2, 50)
            numbers = generate(size, target, form.get("position", ""))
        else:
            raise ValueError("Выберите способ ввода массива.")
    except ValueError as error:
        return jsonify(error=str(error)), 400

    return jsonify(numbers=numbers, target=target, steps=search(numbers, target))


@app.post("/api/bubble-sort")
def bubble_steps():
    return prepare_sort(bubble_sort)


@app.post("/api/insertion-sort")
def insertion_steps():
    return prepare_sort(insertion_sort)


@app.post("/api/quick-sort")
def quick_steps():
    return prepare_sort(quick_sort)


def prepare_sort(sort):
    form = request.form
    try:
        if form.get("mode") == "manual":
            numbers = read_numbers(form.get("numbers", ""))
        elif form.get("mode") == "generate":
            size = integer(form.get("size", ""), "Размер массива", 2, 50)
            numbers = generate_sort_input(size, form.get("order"))
        else:
            raise ValueError("Выберите способ ввода массива.")
    except ValueError as error:
        return jsonify(error=str(error)), 400
    return jsonify(numbers=numbers, steps=sort(numbers))


@app.post("/api/traversal/<method>")
def traversal_steps(method):
    if method not in ("bfs", "dfs"):
        abort(404)
    try:
        graph, edges, start, kind = make_graph(request.form)
    except ValueError as error:
        return jsonify(error=str(error)), 400
    traverse = bfs if method == "bfs" else dfs
    return jsonify(size=len(graph), kind=kind, start=start, edges=edges,
                   steps=traverse(graph, start))


@app.errorhandler(404)
def page_not_found(error):
    return render_template("404.html"), 404


if __name__ == "__main__":
    app.run()
