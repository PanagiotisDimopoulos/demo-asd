"""server.py – Backend κρατήσεων αιθουσών μελέτης (Flask + SQLite).

Εκκίνηση:  python server.py   ->   http://localhost:8000
"""

import re
import sqlite3
from contextlib import closing
from datetime import datetime
from pathlib import Path

from flask import Flask, abort, jsonify, request, send_from_directory

BASE_DIR = Path(__file__).resolve().parent
DB_PATH = BASE_DIR / "bookings.db"

# Μόνο αυτά τα αρχεία σερβίρονται στον browser (όχι το server.py, όχι η βάση).
PUBLIC_FILES = {"index.html", "kratisi.html", "style.css", "app.js"}

ROOMS = [
    {"id": 1, "name": "Αθηνά", "floor": 1, "capacity": 4, "power": True, "projector": False},
    {"id": 2, "name": "Ερμής", "floor": 1, "capacity": 2, "power": True, "projector": False},
    {"id": 3, "name": "Πλάτων", "floor": 2, "capacity": 6, "power": True, "projector": True},
    {"id": 4, "name": "Αριστοτέλης", "floor": 2, "capacity": 8, "power": True, "projector": True},
    {"id": 5, "name": "Ιπποκράτης", "floor": 3, "capacity": 4, "power": False, "projector": False},
    {"id": 6, "name": "Αρχιμήδης", "floor": 3, "capacity": 10, "power": True, "projector": True},
]
ROOMS_BY_ID = {room["id"]: room for room in ROOMS}

# Χρησιμοποιούμε [0-9] και όχι \d, γιατί το \d δέχεται και ψηφία άλλων αλφαβήτων.
DATE_RE = re.compile(r"[0-9]{4}-[0-9]{2}-[0-9]{2}")
TIME_RE = re.compile(r"[0-9]{2}:[0-9]{2}")
EMAIL_RE = re.compile(r"[^\s@]+@[^\s@]+\.[^\s@]+")
ROOM_ID_RE = re.compile(r"[0-9]{1,3}")

app = Flask(__name__, static_folder=None)  # χωρίς αυτόματο φάκελο static
app.config["MAX_CONTENT_LENGTH"] = 16 * 1024  # μέγιστο μέγεθος αιτήματος: 16 KB
if hasattr(app, "json") and hasattr(app.json, "ensure_ascii"):
    app.json.ensure_ascii = False  # τα ελληνικά να φαίνονται κανονικά στο JSON
    app.json.sort_keys = False


# ---------- Βάση δεδομένων ----------
def get_db():
    db = sqlite3.connect(DB_PATH, timeout=10)
    db.row_factory = sqlite3.Row
    return db


def init_db():
    """Δημιουργεί τον πίνακα αν δεν υπάρχει. Το UNIQUE εμποδίζει διπλή κράτηση."""
    with closing(get_db()) as db, db:
        db.execute(
            """
            CREATE TABLE IF NOT EXISTS bookings (
                id         INTEGER PRIMARY KEY AUTOINCREMENT,
                room_id    INTEGER NOT NULL,
                date       TEXT    NOT NULL,
                time       TEXT    NOT NULL,
                name       TEXT    NOT NULL,
                email      TEXT    NOT NULL,
                created_at TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
                UNIQUE (room_id, date, time)
            )
            """
        )


# ---------- Έλεγχοι τιμών ----------
def valid_date(value):
    if not isinstance(value, str) or not DATE_RE.fullmatch(value):
        return False
    try:
        datetime.strptime(value, "%Y-%m-%d")
    except ValueError:
        return False
    return True


def valid_time(value):
    if not isinstance(value, str) or not TIME_RE.fullmatch(value):
        return False
    try:
        datetime.strptime(value, "%H:%M")
    except ValueError:
        return False
    return True


def parse_room_id(value):
    """Δέχεται 3 ή "3". Επιστρέφει το id αν η αίθουσα υπάρχει, αλλιώς None."""
    if isinstance(value, bool):
        return None
    if isinstance(value, str) and ROOM_ID_RE.fullmatch(value):
        value = int(value)
    if isinstance(value, int) and value in ROOMS_BY_ID:
        return value
    return None


def booking_code(booking_id):
    return f"ΒΙΒ-{booking_id:04d}"


def error(message, status):
    return jsonify({"error": message}), status


# ---------- Σελίδες ----------
@app.route("/")
def home():
    return send_from_directory(BASE_DIR, "index.html")


@app.route("/<string:filename>")
def public_file(filename):
    if filename not in PUBLIC_FILES:
        abort(404)
    return send_from_directory(BASE_DIR, filename)


# ---------- API ----------
@app.route("/api/rooms")
def api_rooms():
    date = request.args.get("date", "")
    time = request.args.get("time", "")
    if not valid_date(date):
        return error("Η ημερομηνία πρέπει να είναι της μορφής ΕΕΕΕ-ΜΜ-ΗΗ, π.χ. 2026-12-01.", 400)
    if not valid_time(time):
        return error("Η ώρα πρέπει να είναι της μορφής ΩΩ:ΛΛ, π.χ. 14:00.", 400)

    with closing(get_db()) as db:
        rows = db.execute(
            "SELECT room_id FROM bookings WHERE date = ? AND time = ?",
            (date, time),
        ).fetchall()
    taken = {row["room_id"] for row in rows}

    return jsonify([{**room, "free": room["id"] not in taken} for room in ROOMS])


@app.route("/api/bookings", methods=["GET"])
def api_bookings_list():
    with closing(get_db()) as db:
        rows = db.execute(
            "SELECT id, room_id, date, time, name FROM bookings ORDER BY date, time, room_id"
        ).fetchall()

    # Τα email δεν επιστρέφονται ποτέ.
    return jsonify(
        [
            {
                "code": booking_code(row["id"]),
                "room": row["room_id"],
                "room_name": ROOMS_BY_ID[row["room_id"]]["name"],
                "date": row["date"],
                "time": row["time"],
                "name": row["name"],
            }
            for row in rows
        ]
    )


@app.route("/api/bookings", methods=["POST"])
def api_bookings_create():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return error("Το αίτημα πρέπει να περιέχει έγκυρο JSON.", 400)

    room_id = parse_room_id(data.get("room"))
    if room_id is None:
        return error("Η αίθουσα δεν υπάρχει.", 400)

    date = data.get("date")
    if not valid_date(date):
        return error("Η ημερομηνία πρέπει να είναι της μορφής ΕΕΕΕ-ΜΜ-ΗΗ, π.χ. 2026-12-01.", 400)

    time = data.get("time")
    if not valid_time(time):
        return error("Η ώρα πρέπει να είναι της μορφής ΩΩ:ΛΛ, π.χ. 14:00.", 400)

    name = data.get("name")
    name = name.strip() if isinstance(name, str) else ""
    if not name:
        return error("Το όνομα δεν μπορεί να είναι κενό.", 400)
    if len(name) > 100:
        return error("Το όνομα είναι πολύ μεγάλο (έως 100 χαρακτήρες).", 400)

    email = data.get("email")
    email = email.strip() if isinstance(email, str) else ""
    if len(email) > 254 or not EMAIL_RE.fullmatch(email):
        return error("Το email δεν είναι έγκυρο.", 400)

    try:
        with closing(get_db()) as db, db:
            cursor = db.execute(
                "INSERT INTO bookings (room_id, date, time, name, email) VALUES (?, ?, ?, ?, ?)",
                (room_id, date, time, name, email),
            )
            booking_id = cursor.lastrowid
    except sqlite3.IntegrityError:
        return error("Η αίθουσα είναι ήδη κρατημένη αυτή την ώρα.", 409)

    return (
        jsonify(
            {
                "code": booking_code(booking_id),
                "room": room_id,
                "date": date,
                "time": time,
            }
        ),
        201,
    )


# ---------- Γενικά σφάλματα και κεφαλίδες ----------
@app.errorhandler(404)
def not_found(_):
    return error("Η σελίδα δεν βρέθηκε.", 404)


@app.errorhandler(405)
def method_not_allowed(_):
    return error("Η μέθοδος δεν επιτρέπεται.", 405)


@app.errorhandler(413)
def too_large(_):
    return error("Το αίτημα είναι πολύ μεγάλο.", 413)


@app.after_request
def add_headers(response):
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    return response


init_db()

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=8000, debug=False)