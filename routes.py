import json
from flask import Blueprint, request, jsonify, abort
from database import db, read, write
from services.generator import generate, item
from services.insights import analyze
from services.validation import TABLES, FIELDS
from services.catalog import CATEGORIES
from services.exporter import documents
from services.migration import legacy
from services.rescue import recovery_plan

api = Blueprint("api", __name__)
DEFAULTS = {"theme": "light", "currency": "INR", "compact": False}


@api.before_request
def transaction():
    # A request sees one consistent snapshot. Serialize writers before reading.
    db().execute("BEGIN" if request.method in ("GET", "HEAD") else "BEGIN IMMEDIATE")


def body():
    data = request.get_json()
    if not isinstance(data, dict):
        raise ValueError("Expected a JSON object.")
    return data


def project_ids():
    return [r[0] for r in db().execute("SELECT id FROM projects ORDER BY updated DESC")]


def detailed(p):
    return {**p, "insights": analyze(p), "documents": documents(p)}


@api.get("/templates")
def catalog():
    return jsonify(
        templates=[
            json.loads(r[0])
            for r in db().execute(
                "SELECT data FROM templates ORDER BY CAST(key AS INTEGER)"
            )
        ],
        categories=CATEGORIES,
    )


@api.route("/settings", methods=["GET", "PUT"])
def settings():
    if request.method == "PUT":
        values = body()
        if (
            set(values) - set(DEFAULTS)
            or values.get("theme", "light") not in ("light", "dark")
            or values.get("currency", "INR") not in ("INR", "USD", "EUR")
            or type(values.get("compact", False)) is not bool
        ):
            raise ValueError("Invalid settings.")
        with db():
            db().executemany(
                "INSERT OR REPLACE INTO settings VALUES(?,?)",
                [(k, json.dumps(v)) for k, v in values.items()],
            )
    return jsonify(
        {
            **DEFAULTS,
            **{
                r[0]: json.loads(r[1])
                for r in db().execute("SELECT key,data FROM settings")
            },
        }
    )


@api.post("/preview")
def preview():
    data = body()
    try:
        p = generate(data)
        from services.validation import validate

        validate(p)
    except (TypeError, AttributeError, OverflowError):
        raise ValueError("Check your project inputs.") from None
    return jsonify(detailed(p))


@api.route("/projects", methods=["GET", "POST"])
@api.post("/projects/generate")
def projects():
    if request.method == "GET":
        result = []
        for pid in project_ids():
            p = read(pid)
            result.append(
                {
                    k: p[k]
                    for k in (
                        "id",
                        "name",
                        "category",
                        "idea",
                        "updated",
                        "budget",
                        "currency",
                        "archived",
                    )
                }
                | {"progress": analyze(p)["overall"]}
            )
        return jsonify(result)
    data = body()
    try:
        project = generate(data)
    except (TypeError, AttributeError, OverflowError):
        raise ValueError("Check your project inputs.") from None
    with db():
        p = write(project)
    return jsonify(detailed(p)), 201


@api.route("/projects/<pid>", methods=["GET", "PUT", "DELETE"])
def project(pid):
    p = read(pid)
    if request.method == "DELETE":
        with db():
            db().execute("DELETE FROM projects WHERE id=?", (pid,))
        return "", 204
    if request.method == "PUT":
        update = body()
        p.update(
            {k: v for k, v in update.items() if k in (*FIELDS, *TABLES, "revision")}
        )
        with db():
            p = write(p, pid)
    return jsonify(detailed(p))


@api.post("/projects/<pid>/duplicate")
def duplicate(pid):
    p = read(pid)
    p.update(name=p["name"][:240] + " (copy)", archived=False)
    with db():
        p = write(p)
    return jsonify(detailed(p)), 201


@api.post("/projects/<pid>/archive")
def archive(pid):
    p = read(pid)
    p["archived"] = not p["archived"]
    with db():
        p = write(p, pid)
    return jsonify(detailed(p))


def remove_links(p, table, key):
    if table == "nodes":
        p["connections"] = [
            e for e in p["connections"] if key not in (e["source"], e["target"])
        ]
    if table == "tasks":
        p["milestones"] = [m for m in p["milestones"] if m["task"] != key]
        for t in p["tasks"]:
            if t["depends"] == key:
                t["depends"] = ""


@api.route("/projects/<pid>/<section>", methods=["GET", "POST"])
@api.route("/projects/<pid>/<section>/<key>", methods=["PUT", "DELETE"])
def collection(pid, section, key=None):
    p = read(pid)
    if request.method == "GET":
        extra = {
            "architecture": lambda: {
                "nodes": p["nodes"],
                "connections": p["connections"],
            },
            "mentor": lambda: analyze(p)["mentor"],
            "feasibility": lambda: analyze(p),
            "documents": lambda: documents(p),
        }
        if section in extra:
            return jsonify(extra[section]())
    if section not in TABLES:
        abort(404)
    rows = p[section]
    if request.method == "GET":
        return jsonify(rows)
    if request.method == "POST":
        row = item(**{k: v for k, v in body().items() if k in TABLES[section].split()})
        rows.append(row)
    else:
        row = next((r for r in rows if r["id"] == key), None)
        if row is None:
            abort(404)
        if request.method == "DELETE":
            rows.remove(row)
            remove_links(p, section, key)
        else:
            row.update(
                {k: v for k, v in body().items() if k in TABLES[section].split()}
            )
    with db():
        saved = write(p, pid)
    return jsonify(detailed(saved)), 201 if request.method == "POST" else 200


@api.get("/backup")
def backup():
    return jsonify(format="veyro-2", projects=[read(pid) for pid in project_ids()])


@api.post("/import")
def restore():
    data = body()
    batch = data.get("projects")
    if not isinstance(batch, list) or len(batch) > 250:
        raise ValueError(
            "Choose a Veyro workspace or project JSON backup (up to 250 projects)."
        )
    if data.get("format") not in ("veyro-2", None):
        raise ValueError("Unsupported backup version.")
    with db():
        try:
            ids = [
                write(p if data.get("format") == "veyro-2" else legacy(p))["id"]
                for p in batch
            ]
        except (KeyError, TypeError, AttributeError, IndexError):
            raise ValueError("The backup contains invalid project data.") from None
    return jsonify(ids=ids), 201


@api.post("/rescue")
def rescue():
    f = body()
    p = read(str(f.get("project", "")))
    return jsonify(recovery_plan(f, p))
