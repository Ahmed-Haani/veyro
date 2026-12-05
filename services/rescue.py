from .generator import item


def recovery_plan(f, p):
    if any(
        not isinstance(f.get(k), str) or len(f[k]) > 5000
        for k in ("progress", "problem", "resources", "difficulty")
    ):
        raise ValueError("Describe your progress and blocker.")
    hours = f.get("hours", 0)
    if type(hours) not in (int, float):
        raise ValueError("Enter a number of hours.")
    if not 0 < hours <= 100000:
        raise ValueError("Enter the remaining hours.")
    blocked = f["problem"].strip() or f["difficulty"]
    scope = f"Demonstrate one example of {p['outcome']} within {hours:g} hours."
    tasks = [
        item(
            name=name,
            description=desc,
            hours=round(hours * share, 2),
            phase="Recovery",
            priority="High",
            depends="",
            done=False,
        )
        for name, desc, share in [
            (
                "Reproduce the blocker",
                f"Start from {f['progress'] or 'the last working step'}. Record what triggers: {blocked}",
                0.2,
            ),
            (
                "Build the smallest demo",
                scope + " Use " + (f["resources"] or "one available tool") + ".",
                0.55,
            ),
            (
                "Verify and document",
                f"Test the demo and record whether you resolved {f['difficulty'] or blocked}.",
                0.25,
            ),
        ]
    ]
    for a, b in zip(tasks, tasks[1:]):
        b["depends"] = a["id"]
    return dict(
        scope=scope,
        tasks=tasks,
        alternative="Use sample inputs to isolate the working portion before reconnecting the full system.",
    )
