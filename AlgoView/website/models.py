"""Структура базы и начальная загрузка учебных материалов."""
import json
from pathlib import Path

from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import inspect, text

db = SQLAlchemy()
CONTENT = Path(__file__).parent / "content"


class Category(db.Model):
    __tablename__ = "categories"
    slug = db.Column(db.String, primary_key=True)
    position = db.Column(db.Integer, nullable=False)
    name = db.Column(db.String, nullable=False)
    description = db.Column(db.Text, nullable=False)
    intro = db.Column(db.Text, nullable=False)
    lessons = db.relationship("Lesson", back_populates="category", order_by="Lesson.position")


class Lesson(db.Model):
    __tablename__ = "lessons"
    slug = db.Column(db.String, primary_key=True)
    category_slug = db.Column(db.ForeignKey("categories.slug"), nullable=False)
    position = db.Column(db.Integer, nullable=False)
    name = db.Column(db.String, nullable=False)
    description = db.Column(db.Text, nullable=False)
    level = db.Column(db.String, nullable=False)
    time = db.Column(db.String, nullable=False)
    space = db.Column(db.String, nullable=False)
    player = db.Column(db.String, nullable=False)
    time_note = db.Column(db.Text, nullable=False)
    space_note = db.Column(db.Text, nullable=False)
    application = db.Column(db.Text, nullable=False)
    category = db.relationship("Category", back_populates="lessons")
    questions = db.relationship("Question", order_by="Question.position")
    problems = db.relationship("Problem", order_by="Problem.position")


class Question(db.Model):
    __tablename__ = "questions"
    lesson_slug = db.Column(db.ForeignKey("lessons.slug"), primary_key=True)
    position = db.Column(db.Integer, primary_key=True)
    text = db.Column(db.Text, nullable=False)
    options = db.Column(db.JSON, nullable=False)
    answer = db.Column(db.Integer, nullable=False)
    why = db.Column(db.Text, nullable=False)
    example = db.Column(db.JSON, nullable=False)

    def as_dict(self):
        return dict(text=self.text, options=self.options, answer=self.answer,
                    why=self.why, example=self.example)


TAG_NAMES = json.loads((CONTENT / "tags.json").read_text(encoding="utf-8"))


class Problem(db.Model):
    __tablename__ = "problems"
    code = db.Column(db.String, primary_key=True)
    lesson_slug = db.Column(db.ForeignKey("lessons.slug"), nullable=False)
    position = db.Column(db.Integer, nullable=False)
    hint = db.Column(db.Text, nullable=False)
    name = db.Column(db.String, nullable=False)
    rating = db.Column(db.Integer, nullable=False)
    tags = db.Column(db.JSON, nullable=False)

    solved_count = db.Column(db.Integer)
    synced_at = db.Column(db.Integer)  # Время получения статистики, Unix-секунды.

    @property
    def tag_names(self):
        return [TAG_NAMES.get(tag, tag) for tag in self.tags]

    @property
    def url(self):
        return f"https://codeforces.com/problemset/problem/{self.code[:-1]}/{self.code[-1]}?locale=ru"


def read_content(name):
    return json.loads((CONTENT / name).read_text(encoding="utf-8"))


def initialize():
    """Создаём таблицы один раз. Перезапуск не затирает изменения в базе."""
    db.create_all()
    # create_all не добавляет столбцы в существующую таблицу.
    if db.engine.dialect.name == "sqlite":
        with db.engine.begin() as connection:
            columns = {c["name"] for c in inspect(connection).get_columns("problems")}
            if "solved_count" not in columns:
                connection.execute(text("ALTER TABLE problems ADD COLUMN solved_count INTEGER"))
            if "synced_at" not in columns:
                connection.execute(text("ALTER TABLE problems ADD COLUMN synced_at INTEGER"))

    if not db.session.scalar(db.select(Category.slug).limit(1)):
        seed_lessons()
        db.session.flush()

    # При обновлении добавляем только новые коды, сохраняя данные из API.
    existing = set(db.session.scalars(db.select(Problem.code)))
    for slug, problems in read_content("problems.json").items():
        for position, item in enumerate(problems):
            if item["code"] not in existing:
                db.session.add(Problem(lesson_slug=slug, position=position, **item))
    db.session.commit()


def seed_lessons():
    questions = read_content("questions.json")
    for number, group in enumerate(read_content("lessons.json")):
        lessons = group.pop("lessons")
        category = Category(position=number, **group)
        db.session.add(category)
        for pos, item in enumerate(lessons):
            lesson = Lesson(position=pos, category=category, **item)
            db.session.add(lesson)
            for i, question in enumerate(questions[lesson.slug]):
                lesson.questions.append(Question(position=i, **question))
