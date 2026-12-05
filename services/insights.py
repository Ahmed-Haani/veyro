def analyze(p):
    def percent(rows):
        return round(100 * sum(rows) / len(rows)) if rows else 0

    tasks, skills, res = p["tasks"], p["skills"], p["resources"]
    required = [r for r in res if not r["optional"]]
    planned = round(sum(r["qty"] * r["cost"] for r in required if not r["owned"]), 2)
    actual = round(sum(e["amount"] for e in p["expenses"]), 2)
    done = {t["id"] for t in tasks if t["done"]}
    readiness = [r["owned"] for r in required]
    progress = [t["done"] for t in tasks] + [s["done"] for s in skills] + readiness
    pending = [t for t in tasks if not t["done"]]
    next_task = next(
        (t for t in pending if not t["depends"] or t["depends"] in done), None
    )
    learning = [s for s in skills if not s["done"]]
    effort = sum(t["hours"] for t in pending) + sum(s["hours"] for s in learning)
    missing = [r for r in required if not r["owned"]]
    checks = [
        (
            "Budget",
            planned + actual <= p["budget"],
            "Use an owned resource or free substitute.",
        ),
        (
            "Time",
            effort <= p["hours"],
            "Keep one input and one visible result for the first version.",
        ),
        (
            "Learning",
            not learning,
            "Practice " + learning[0]["name"] + " on a small example."
            if learning
            else "",
        ),
        (
            "Resources",
            not missing,
            "Prepare " + missing[0]["name"] + " first." if missing else "",
        ),
        (
            "Complexity",
            p["level"] != "Beginner" or len(p["nodes"]) <= 3,
            "Test three core blocks before adding more.",
        ),
        (
            "Prerequisites",
            bool(tasks)
            and all(
                not t["depends"] or t["depends"] in done for t in tasks if t["done"]
            ),
            "Add a task or finish the prerequisites of tasks marked complete.",
        ),
    ]
    mentor = (
        ("Learn " + learning[0]["name"], learning[0]["practice"], "Learning")
        if learning
        else (
            (
                "Prepare " + missing[0]["name"],
                missing[0]["alternative"] or "Mark it ready once you can use it.",
                "Resources",
            )
            if missing
            else (
                (next_task["name"], next_task["description"], "Build checklist")
                if next_task
                else (
                    "Review your project story",
                    "Check the evidence and export your project.",
                    "Export",
                )
            )
        )
    )
    return dict(
        overall=percent(progress),
        tasks=percent([t["done"] for t in tasks]),
        learning=percent([s["done"] for s in skills]),
        readiness=percent(readiness),
        milestones=percent([m["task"] in done for m in p["milestones"]]),
        planned=planned,
        actual=actual,
        remaining=round(p["budget"] - actual, 2),
        effort=effort,
        utilization=round(actual / p["budget"] * 100) if p["budget"] else None,
        score=percent([ok for _, ok, _ in checks]),
        checks=checks,
        mentor=mentor,
    )
