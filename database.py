import json
import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from uuid import uuid4
from flask import current_app, g, abort
from services.validation import TABLES, FIELDS, validate
from services.catalog import templates


def db():
    if "db" not in g:
        path = current_app.config["DATABASE"]
        Path(path).parent.mkdir(parents=True, exist_ok=True)
        g.db = sqlite3.connect(path, timeout=10)
        g.db.row_factory = sqlite3.Row
        g.db.execute("PRAGMA foreign_keys=ON")
    return g.db


def initialize():
    con = db()
    con.execute(
        "CREATE TABLE IF NOT EXISTS projects(id TEXT PRIMARY KEY, owner_id TEXT, data TEXT NOT NULL, created TEXT, updated TEXT, revision INTEGER)"
    )
    for table in TABLES:
        con.execute(
            f"CREATE TABLE IF NOT EXISTS {table}(project_id TEXT REFERENCES projects(id) ON DELETE CASCADE, id TEXT, position INTEGER, data TEXT NOT NULL, PRIMARY KEY(project_id,id))"
        )
    for table in ("templates", "settings"):
        con.execute(
            f"CREATE TABLE IF NOT EXISTS {table}(key TEXT PRIMARY KEY, data TEXT)"
        )
    con.executemany(
        "INSERT OR REPLACE INTO templates VALUES(?,?)",
        [(t["key"], json.dumps(t)) for t in templates()],
    )
    con.commit()


def read(pid):
    row = db().execute("SELECT * FROM projects WHERE id=?", (pid,)).fetchone()
    if not row:
        abort(404, "Project not found.")
    p = json.loads(row["data"])
    p.update({k: row[k] for k in ("id", "created", "updated", "revision")})
    for table in TABLES:
        p[table] = [
            json.loads(r[0])
            for r in db().execute(
                f"SELECT data FROM {table} WHERE project_id=? ORDER BY position", (pid,)
            )
        ]
    return p


def write(p, pid=None):
    validate(p)
    stamp = datetime.now(timezone.utc).isoformat()
    con = db()
    data = json.dumps({k: p[k] for k in FIELDS})
    if pid:
        cur = con.execute(
            "UPDATE projects SET data=?,updated=?,revision=revision+1 WHERE id=? AND revision=?",
            (data, stamp, pid, p.get("revision")),
        )
        if cur.rowcount != 1:
            abort(409, "This project changed in another tab. Reload before editing.")
    else:
        pid = uuid4().hex
        con.execute(
            "INSERT INTO projects VALUES(?,NULL,?,?,?,1)", (pid, data, stamp, stamp)
        )
    for table in TABLES:
        con.execute(f"DELETE FROM {table} WHERE project_id=?", (pid,))
        con.executemany(
            f"INSERT INTO {table} VALUES(?,?,?,?)",
            [(pid, r["id"], i, json.dumps(r)) for i, r in enumerate(p[table])],
        )
    return read(pid)
