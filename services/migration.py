from .generator import generate, item


def legacy(old):
    required = (
        "type",
        "parts",
        "nodes",
        "edges",
        "milestones",
        "skills",
        "weeks",
        "name",
        "budget",
        "notes",
        "problem",
        "goal",
    )
    if not isinstance(old, dict) or any(k not in old for k in required):
        raise ValueError("Unrecognized backup. Import a Veyro JSON export.")
    p = generate(
        dict(
            name=old["name"],
            idea=old["problem"],
            outcome=old["goal"],
            budget=old["budget"],
            hours=old["weeks"] * 8,
            category={
                "iot": "IoT",
                "research": "General engineering",
                "software": "Software development",
                "electronics": "Electronics",
            }.get(old["type"], "Custom"),
        )
    )
    p["resources"] = [
        dict(
            id=r["id"],
            name=r["name"],
            kind=r["category"],
            qty=r["qty"],
            cost=r["cost"],
            owned=False,
            optional=False,
            alternative="",
        )
        for r in old["parts"]
    ]
    p["nodes"] = [{**n, "description": ""} for n in old["nodes"]]
    p["connections"] = [
        dict(id=e["id"], source=e["from"], target=e["to"], description="")
        for e in old["edges"]
    ]
    p["tasks"] = [
        dict(
            id=m["id"],
            name=m["name"],
            done=m["done"],
            hours=m["estimate"] * 8,
            priority="Normal",
            phase="Build",
            depends="",
            description="",
        )
        for m in old["milestones"]
    ]
    p["milestones"] = [item(name=t["name"], task=t["id"]) for t in p["tasks"]]
    p["skills"] = [
        item(name=k, done=v, hours=1, description="", practice="")
        for k, v in old["skills"].items()
    ]
    p["notes"] = (
        [item(name="Imported notes", description=old["notes"])] if old["notes"] else []
    )
    return p
