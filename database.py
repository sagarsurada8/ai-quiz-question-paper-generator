import json
import sqlite3
from datetime import datetime
from pathlib import Path

DB_NAME = str(Path(__file__).resolve().parent / "quiz_history.db")


def _connect():
    con = sqlite3.connect(DB_NAME)
    con.row_factory = sqlite3.Row
    return con


def create_table():
    with _connect() as con:
        con.execute("""
            CREATE TABLE IF NOT EXISTS quiz_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                topic TEXT NOT NULL,
                difficulty TEXT NOT NULL,
                question_type TEXT NOT NULL,
                total_questions INTEGER NOT NULL,
                score INTEGER NOT NULL,
                created_at TEXT NOT NULL
            )
        """)
        con.execute("""
            CREATE TABLE IF NOT EXISTS generated_items (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                kind TEXT NOT NULL,
                title TEXT NOT NULL,
                subject TEXT NOT NULL,
                topic TEXT NOT NULL,
                class_level TEXT NOT NULL DEFAULT '',
                education_level TEXT NOT NULL DEFAULT '',
                difficulty TEXT NOT NULL,
                question_type TEXT NOT NULL,
                total_questions INTEGER NOT NULL,
                total_marks INTEGER NOT NULL DEFAULT 0,
                status TEXT NOT NULL DEFAULT 'Saved',
                source_type TEXT NOT NULL DEFAULT 'topic',
                source_filename TEXT NOT NULL DEFAULT '',
                pdf_filename TEXT NOT NULL DEFAULT '',
                content_json TEXT NOT NULL,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )
        """)
        con.execute("""
            CREATE TABLE IF NOT EXISTS extracted_pdfs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                filename TEXT NOT NULL,
                file_size INTEGER NOT NULL,
                char_count INTEGER NOT NULL,
                extracted_text TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
        """)


def save_result(topic, difficulty, question_type, total, score):
    with _connect() as con:
        con.execute(
            """INSERT INTO quiz_history
            (topic, difficulty, question_type, total_questions, score, created_at)
            VALUES (?, ?, ?, ?, ?, ?)""",
            (
                topic,
                difficulty,
                question_type,
                total,
                score,
                datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            ),
        )


def get_history():
    with _connect() as con:
        return con.execute(
            """SELECT topic, difficulty, question_type,
                      total_questions, score, created_at
               FROM quiz_history ORDER BY id DESC"""
        ).fetchall()


def _row_to_generated_item(row: sqlite3.Row) -> dict:
    item = dict(row)
    try:
        item["content"] = json.loads(item.pop("content_json"))
    except Exception:
        item["content"] = {}
    return item


def save_generated_item(
    *,
    kind: str,
    title: str,
    subject: str,
    topic: str,
    class_level: str = "",
    education_level: str = "",
    difficulty: str,
    question_type: str,
    total_questions: int,
    total_marks: int,
    status: str = "Saved",
    source_type: str = "topic",
    source_filename: str = "",
    pdf_filename: str = "",
    content: dict,
) -> int:
    create_table()
    now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    with _connect() as con:
        cur = con.execute(
            """INSERT INTO generated_items (
                kind, title, subject, topic, class_level, education_level,
                difficulty, question_type, total_questions, total_marks,
                status, source_type, source_filename, pdf_filename,
                content_json, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                kind,
                title,
                subject,
                topic,
                class_level,
                education_level,
                difficulty,
                question_type,
                total_questions,
                total_marks,
                status,
                source_type,
                source_filename,
                pdf_filename,
                json.dumps(content),
                now,
                now,
            ),
        )
        return int(cur.lastrowid)


def update_generated_item_pdf(item_id: int, pdf_filename: str, status: str = "PDF Generated") -> None:
    now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    with _connect() as con:
        con.execute(
            """UPDATE generated_items
               SET pdf_filename = ?, status = ?, updated_at = ?
               WHERE id = ?""",
            (pdf_filename, status, now, item_id),
        )


def list_generated_items(
    search: str = "",
    subject: str = "",
    kind: str = "",
    date_filter: str = "",
) -> list[dict]:
    create_table()
    query = "SELECT * FROM generated_items WHERE 1=1"
    params: list[object] = []

    if search:
        like = f"%{search.strip()}%"
        query += " AND (title LIKE ? OR subject LIKE ? OR topic LIKE ?)"
        params.extend([like, like, like])
    if subject and subject != "All":
        query += " AND subject = ?"
        params.append(subject)
    if kind and kind != "All":
        query += " AND kind = ?"
        params.append(kind)
    if date_filter:
        query += " AND created_at LIKE ?"
        params.append(f"{date_filter.strip()}%")

    query += " ORDER BY id DESC"
    with _connect() as con:
        rows = con.execute(query, params).fetchall()
    return [_row_to_generated_item(r) for r in rows]


def get_generated_item(item_id: int) -> dict | None:
    create_table()
    with _connect() as con:
        row = con.execute(
            "SELECT * FROM generated_items WHERE id = ?", (item_id,)
        ).fetchone()
    return _row_to_generated_item(row) if row else None


def delete_generated_item(item_id: int) -> bool:
    create_table()
    with _connect() as con:
        cur = con.execute("DELETE FROM generated_items WHERE id = ?", (item_id,))
        return cur.rowcount > 0


def save_extracted_pdf(filename: str, file_size: int, extracted_text: str) -> int:
    create_table()
    now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    with _connect() as con:
        cur = con.execute(
            """INSERT INTO extracted_pdfs
               (filename, file_size, char_count, extracted_text, created_at)
               VALUES (?, ?, ?, ?, ?)""",
            (filename, file_size, len(extracted_text), extracted_text, now),
        )
        return int(cur.lastrowid)


def list_extracted_pdfs(limit: int = 20) -> list[dict]:
    create_table()
    with _connect() as con:
        rows = con.execute(
            """SELECT id, filename, file_size, char_count, extracted_text, created_at
               FROM extracted_pdfs ORDER BY id DESC LIMIT ?""",
            (limit,),
        ).fetchall()
    return [dict(r) for r in rows]


def get_extracted_pdf(pdf_id: int) -> dict | None:
    create_table()
    with _connect() as con:
        row = con.execute(
            """SELECT id, filename, file_size, char_count, extracted_text, created_at
               FROM extracted_pdfs WHERE id = ?""",
            (pdf_id,),
        ).fetchone()
    return dict(row) if row else None


def get_dashboard_stats() -> dict:
    create_table()
    with _connect() as con:
        quiz_count = con.execute(
            "SELECT COUNT(*) FROM generated_items WHERE kind = 'quiz'"
        ).fetchone()[0]
        paper_count = con.execute(
            "SELECT COUNT(*) FROM generated_items WHERE kind = 'paper'"
        ).fetchone()[0]
        total_questions_items = con.execute(
            "SELECT COALESCE(SUM(total_questions), 0) FROM generated_items"
        ).fetchone()[0]
        total_pdfs = con.execute(
            "SELECT COUNT(*) FROM extracted_pdfs"
        ).fetchone()[0]
        attempt_count = con.execute(
            "SELECT COUNT(*) FROM quiz_history"
        ).fetchone()[0]
        attempt_questions = con.execute(
            "SELECT COALESCE(SUM(total_questions), 0) FROM quiz_history"
        ).fetchone()[0]

        recent_rows = con.execute(
            """SELECT id, kind, title, subject, topic, difficulty, question_type,
                      total_questions, total_marks, status, pdf_filename, created_at
               FROM generated_items ORDER BY id DESC LIMIT 6"""
        ).fetchall()

        recent_paper_rows = con.execute(
            """SELECT id, kind, title, subject, topic, difficulty, question_type,
                      total_questions, total_marks, status, pdf_filename, created_at
               FROM generated_items WHERE kind = 'paper' ORDER BY id DESC LIMIT 5"""
        ).fetchall()

        subject_rows = con.execute(
            """SELECT subject, COUNT(*) AS count, COALESCE(SUM(total_questions), 0) AS questions
               FROM generated_items
               GROUP BY subject
               ORDER BY count DESC
               LIMIT 6"""
        ).fetchall()

        type_rows = con.execute(
            """SELECT question_type, COUNT(*) AS count
               FROM generated_items
               GROUP BY question_type
               ORDER BY count DESC"""
        ).fetchall()

        difficulty_rows = con.execute(
            """SELECT difficulty, COUNT(*) AS count
               FROM generated_items
               GROUP BY difficulty
               ORDER BY count DESC"""
        ).fetchall()

    return {
        "total_quizzes": int(quiz_count),
        "total_papers": int(paper_count),
        "total_questions": int(total_questions_items + attempt_questions),
        "total_pdfs": int(total_pdfs),
        "total_attempts": int(attempt_count),
        "recent_activity": [dict(r) for r in recent_rows],
        "recent_papers": [dict(r) for r in recent_paper_rows],
        "stats_by_subject": [dict(r) for r in subject_rows],
        "stats_by_type": [dict(r) for r in type_rows],
        "stats_by_difficulty": [dict(r) for r in difficulty_rows],
    }
