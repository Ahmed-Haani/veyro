from uuid import uuid4
import re
from .catalog import ROWS, CATEGORIES


def item(**fields):
    return {"id": uuid4().hex, **fields}


def generate(form):
    for key in (
        "idea",
        "name",
        "known",
        "equipment",
        "outcome",
        "category",
        "level",
        "team",
    ):
        if key in form and not isinstance(form[key], str):
            raise ValueError(f"Enter text for {key}.")
    selected = form.get("template", "")
    words = set(
        re.findall(
            r"\w+",
            (str(form.get("idea", "")) + " " + str(form.get("name", ""))).lower(),
        )
    )
    category = form.get("category", "Custom")
    if selected != "":
        if str(selected) not in {str(i) for i in range(len(ROWS))}:
            raise ValueError("Choose an existing template.")
        row = ROWS[int(selected)]
    else:
        scored = [
            (len(words.intersection(r[2].split())), r[1] == category, -i, r)
            for i, r in enumerate(ROWS)
        ]
        best = max(scored)
        row = best[-1] if best[0] or (best[1] and not form.get("idea")) else ROWS[-1]
    if selected == "" and not words and category == "Custom":
        hints = set(
            re.findall(
                r"\w+",
                (form.get("equipment", "") + " " + form.get("known", "")).lower(),
            )
        )
        row = (
            max(
                ROWS[:-1],
                key=lambda r: len(
                    hints.intersection((r[2] + " " + r[6] + " " + r[7]).lower().split())
                ),
            )
            if hints
            else ROWS[2]
        )
    title, group, _, source, logic, result, tool, part, price = row
    name = form.get("name") or (str(form.get("idea", ""))[:60] or title)
    idea = form.get("idea") or f"Turn {source.lower()} into a usable {result.lower()}."
    budget = float(form.get("budget", 0))
    zero = form.get("zero", budget == 0)
    if zero:
        budget = 0
    owned = form.get("equipment", "")
    known = form.get("known", "")
    currency = form.get("currency", "INR")
    if currency != "INR" and part:
        price = 0  # Local estimates are in INR only. Ask for a local quote in the resource row.
    resources = [
        item(
            name=tool,
            kind="Software",
            qty=1,
            cost=0,
            owned=tool.lower() in owned.lower(),
            optional=False,
            alternative="Use an equivalent free tool already installed.",
        )
    ]
    if part:
        available = part.lower() in owned.lower()
        sim = zero and not available
        resources.append(
            item(
                name="Sample readings (CSV)" if sim else part,
                kind="Simulation" if sim else "Hardware",
                cost=0 if sim else price,
                qty=1,
                owned=available,
                optional=False,
                alternative=(
                    "Enter a local supplier quote. "
                    if currency != "INR" and not sim
                    else ""
                )
                + "Use a small CSV of readings to test the same logic.",
            )
        )
    if part and not zero:
        resources.append(
            item(
                name="CSV test fixture",
                kind="Simulation",
                qty=1,
                cost=0,
                owned=False,
                optional=True,
                alternative="Record three typical input values for repeatable tests.",
            )
        )
    for entry in filter(None, map(str.strip, owned.split(","))):
        if all(entry.lower() != r["name"].lower() for r in resources):
            resources.append(
                item(
                    name=entry,
                    kind="Equipment",
                    qty=1,
                    cost=0,
                    owned=True,
                    optional=False,
                    alternative="",
                )
            )
    skills = []
    for skill, practice in [
        (tool, f"Open {tool} and save a tiny example."),
        ("Input validation", f"Try one valid and one missing {source.lower()}."),
        (
            "Testing",
            f"Write down the expected {result.lower()} and check it against a real run.",
        ),
    ]:
        skills.append(
            item(
                name=skill,
                description=practice,
                practice=practice,
                hours=1 if skill == tool else 2,
                done=skill.lower() in [s.strip().lower() for s in known.split(",")],
            )
        )
    explanations = {
        tool: "Get comfortable opening, changing and saving a small example.",
        "Input validation": "Check that information is usable before processing it.",
        "Testing": "Compare what happened with the result you expected.",
    }
    for skill in skills:
        skill["description"] = explanations[skill["name"]]
    previous = {s["name"].lower() for s in skills}
    for entry in filter(None, map(str.strip, known.split(","))):
        if entry.lower() not in previous:
            skills.append(
                item(
                    name=entry,
                    description="Existing skill",
                    practice="",
                    hours=0,
                    done=True,
                )
            )
            previous.add(entry.lower())
    nodes = [
        item(name=n, description=d)
        for n, d in [
            (source, "Input • Collect one example."),
            (logic, "Processing • Transform the input."),
            (result, "Output • Show the result."),
        ]
    ]
    edges = [
        item(source=a["id"], target=b["id"], description="Pass the result forward")
        for a, b in zip(nodes, nodes[1:])
    ]
    tasks = []
    for phase, n, detail, h in [
        (
            "Define",
            "Choose a success test",
            f"Describe one example of {result.lower()} that would meet your goal.",
            1,
        ),
        (
            "Prototype",
            "Prepare an example input",
            f"Create a small example of {source.lower()} with {tool}.",
            2,
        ),
        ("Build", logic, f"Use the example input to produce {result.lower()}.", 4),
        (
            "Test",
            "Test an edge case",
            "Try an empty input and a typical input. Record the differences.",
            2,
        ),
        (
            "Share",
            "Capture the working result",
            "Save a screenshot or demonstration and describe what you verified.",
            1,
        ),
    ]:
        tasks.append(
            item(
                name=n,
                description=detail,
                phase=phase,
                hours=h,
                priority="High" if phase == "Build" else "Normal",
                depends=tasks[-1]["id"] if tasks else "",
                done=False,
            )
        )
    return dict(
        name=name,
        category=form.get("category")
        if form.get("category") in CATEGORIES and category != "Custom"
        else group,
        idea=idea,
        outcome=form.get("outcome") or result,
        level=form.get("level", "Beginner"),
        team=form.get("team", "Individual"),
        hours=float(form.get("hours", 12)),
        budget=budget,
        zero=zero,
        known=known,
        equipment=owned,
        currency=form.get("currency", "INR"),
        archived=False,
        drafts={},
        resources=resources,
        skills=skills,
        nodes=nodes,
        connections=edges,
        tasks=tasks,
        milestones=[
            item(name="Working prototype", task=tasks[2]["id"]),
            item(name="Ready to present", task=tasks[-1]["id"]),
        ],
        notes=[],
        expenses=[],
    )
