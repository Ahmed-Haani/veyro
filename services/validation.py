import math
from .catalog import CATEGORIES

TABLES = {
    "resources": "name kind qty cost owned optional alternative",
    "skills": "name description practice hours done",
    "tasks": "name description phase hours priority depends done",
    "milestones": "name task",
    "nodes": "name description",
    "connections": "source target description",
    "expenses": "name amount",
    "notes": "name description",
}
FIELDS = "name category idea outcome level team hours budget zero known equipment currency archived drafts".split()
NUMBERS = {"budget", "qty", "cost", "amount", "hours"}
FLAGS = {"done", "zero", "archived", "owned", "optional"}


def valid_fields(obj, keys):
    if not isinstance(obj, dict):
        raise ValueError("Expected an object.")
    for k in keys:
        v = obj.get(k)
        if k in NUMBERS:
            if (
                type(v) not in (float, int)
                or not math.isfinite(v)
                or not 0 <= v <= 1e9
                or (k == "qty" and (v < 1 or int(v) != v))
            ):
                raise ValueError(f"Invalid number for {k}.")
        elif k in FLAGS:
            if type(v) is not bool:
                raise ValueError(f"Invalid checkbox for {k}.")
        elif k == "drafts":
            if not isinstance(v, dict) or any(
                key not in ("Report", "README", "Portfolio", "LinkedIn", "Summary")
                or not isinstance(val, str)
                or len(val) > 100000
                for key, val in v.items()
            ):
                raise ValueError("Invalid document drafts.")
        elif (
            not isinstance(v, str)
            or len(v) > 30000
            or (k in ("name", "id") and (not v.strip() or len(v) > 250))
        ):
            raise ValueError(f"Invalid text for {k}.")


def validate(p):
    valid_fields(p, FIELDS)
    if (
        p["category"] not in CATEGORIES
        or p["currency"] not in ("INR", "USD", "EUR")
        or p["hours"] <= 0
        or (p["zero"] and p["budget"] != 0)
    ):
        raise ValueError(
            "Check the category, currency, zero-budget setting and available hours."
        )
    ids = {}
    for table, fields in TABLES.items():
        rows = p.get(table)
        if not isinstance(rows, list) or len(rows) > 1000:
            raise ValueError(f"Invalid {table} list.")
        ids[table] = set()
        for row in rows:
            valid_fields(row, ["id", *fields.split()])
            if row["id"] in ids[table]:
                raise ValueError(f"Duplicate ID in {table}.")
            ids[table].add(row["id"])
    for e in p["connections"]:
        if e["source"] == e["target"] or not {e["source"], e["target"]} <= ids["nodes"]:
            raise ValueError("Choose two different existing blocks.")
    parents = {t["id"]: t["depends"] for t in p["tasks"]}
    for key, parent in parents.items():
        seen = {key}
        while parent:
            if parent in seen or parent not in parents:
                raise ValueError(
                    "Tasks require an existing prerequisite and an acyclic order."
                )
            seen.add(parent)
            parent = parents[parent]
    if any(m["task"] not in parents for m in p["milestones"]):
        raise ValueError("Choose an existing task for each milestone.")
