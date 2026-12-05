def documents(p):
    done = [t["name"] for t in p["tasks"] if t["done"]]
    nl = "\n"
    tools = ", ".join(r["name"] for r in p["resources"]) or "None listed"
    progress = f"{len(done)} of {len(p['tasks'])} tasks completed"
    summary = f"{p['name']} is a {p['category'].lower()} project. {p['idea']}\n\nTarget outcome: {p['outcome']}."
    evidence = (
        nl.join(f"- {n['name']}: {n['description']}" for n in p["notes"])
        or "No observations recorded yet."
    )
    roadmap = nl.join(
        f"- [{'x' if t['done'] else ' '}] {t['name']}" for t in p["tasks"]
    )
    arch = nl.join("- " + n["name"] + ": " + n["description"] for n in p["nodes"])
    report = f"# {p['name']}\n\n{summary}\n\n## Tools and components\n{tools}\n\n## Architecture\n{arch}\n\n## Build checklist\n{roadmap}\n\n## Challenges, solutions and evidence\n{evidence}\n\n## Future improvements\nTry a second input case and document the result."
    from .insights import analyze

    metrics = analyze(p)
    report += (
        f"\n\n## Budget ({p['currency']})\nAllowance: {p['budget']:.2f}\n"
        f"Planned remaining purchases: {metrics['planned']:.2f}\n"
        f"Recorded spending: {metrics['actual']:.2f}\nRemaining allowance: {metrics['remaining']:.2f}"
    )
    report += "\n\n## Learning roadmap\n" + nl.join(
        f"- [{'x' if s['done'] else ' '}] {s['name']}" for s in p["skills"]
    )
    readme = f"# {p['name']}\n\n{summary}\n\n## Technology\n{tools}\n\n## Features and implementation progress\n{roadmap}\n\n## Build notes\n{evidence}"
    return {
        "Report": report,
        "README": readme,
        "Portfolio": f"{summary}\n\nTools: {tools}. Progress: {progress}.\n\n{evidence}",
        "LinkedIn": f"I’m building {p['name']} to explore {p['outcome']}.\n\n{p['idea']}\n\nProgress so far: {progress}.\n\nTools I’m using: {tools}.",
        "Summary": summary,
        **p["drafts"],
    }
