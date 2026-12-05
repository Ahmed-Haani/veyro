# Veyro

**From vision to reality.** A local project planner for students, makers and independent builders. Start with a goal, a template or an empty idea. Veyro drafts resources, learning steps, an editable system diagram and a build checklist. Everything runs on your computer after setup.

## Run on Windows

Install Python 3.10 or newer. Extract the ZIP, open the folder containing `app.py` in VS Code, and open its terminal. Run these commands from that folder.

```powershell
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe app.py
```

Open **http://127.0.0.1:5000**. Keep the terminal running and press Ctrl+C to stop. On subsequent launches, run only the last command. If port 5000 is occupied, use `.\.venv\Scripts\python.exe -m flask --app app:create_app run --port 5050` and open port 5050.

## Run on macOS or Linux

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python app.py
```

Flask is the only direct Python dependency. Installation requires internet access or a local wheel collection. The running application uses local assets, system font fallbacks, local rules and Python’s built-in SQLite support. No Node build step is needed.

## First project walkthrough

1. Open **Templates** and select **Weather station**.
2. Enter an outcome such as “show five readings on one chart.” Set a time allowance and list the tools you own.
3. Keep **Plan without purchases** checked for a CSV-based prototype. Review the generated resources and tasks before creating the project.
4. Use **Overview** to see the next action. Mark resources ready and record skills as you learn them.
5. Edit a block in **Architecture**, set a prerequisite in **Build checklist** and tick a task after testing it. The linked milestone updates with the task.
6. Record purchases in **Budget** and evidence in **Notes**. In **Export**, edit a generated draft and download it. Select the report and use **Print / PDF** for a printable copy.

## What is included

| Area | Functionality |
| --- | --- |
| Workspace | Project wizard, search, status/category filters, grid/list, duplication, archiving, restore and confirmed deletion |
| Planning | Eleven editable blueprints, keyword matching, custom fallback, equipment and prior skills, zero-budget alternatives |
| Learning and build | Ordered practice activities, estimates, priorities, prerequisites, checklist reordering and linked milestones |
| Architecture | Editable blocks, directed connections, descriptions and SVG download |
| Finance | Quantity × unit costs, optional items, owned resources, expense ledger, remaining allowance |
| Guidance | Six transparent feasibility checks, progress-based mentor, rescue preview with explicit application |
| Export | Editable report, README, summary, portfolio and LinkedIn drafts, Markdown/text, CSV, SVG, JSON and browser printing |
| Interface | Local light/dark preference, compact rows, responsive sidebar and Ctrl+K command palette |

## Rules and assumptions

- Typed ideas are matched against blueprint keywords. Templates override keyword matching. An unmatched idea gets a general input → process → output plan. A blank idea can use the selected category or available equipment as a starting point.
- Prices in the catalog are illustrative INR estimates. In other currencies, enter local quotes in Resources. The app does not convert currencies or fetch prices.
- Planned spending counts required items still to acquire. Actual spending is the sum of recorded expenses. After buying an item, mark it ready to avoid counting the same future purchase twice in the budget-fit check.
- Project progress is the fraction of completed tasks, completed learning steps and ready required resources. Milestone progress is reported separately because milestones already link to tasks. A completed project reaches 100% of tracked items.
- Feasibility is an estimate. Each passing check contributes one sixth of the score. Checks cover budget, estimated remaining hours, learning gaps, missing resources, the beginner three-block complexity heuristic and task prerequisites. Task hours are sequential estimates.
- A resource can be marked ready once available. Free software can still require installation or preparation. Document drafts follow live project data until edited. Edited drafts stay saved until regenerated.
- Rescue generates a preview. Applying it keeps completed tasks, replaces the unfinished checklist and its dependent milestones, updates the goal and time allowance, and records a recovery note. Export a JSON backup first if you want to retain both roadmaps.

## Storage and migration

The database is created automatically at `instance/veyro.db` on first launch. Projects persist across browser refreshes and server restarts. The `owner_id` column is reserved for future development. This edition is intended for one local workspace.

Use **Settings → Export workspace** for every project or **Export → JSON backup** for a single one. **Settings → Import JSON** adds new copies and keeps existing projects. Settings are local preferences and are separate from project backups.

For the original frontend, export a backup **from the original browser and origin** where the projects were saved. Import that JSON into the new app. Parts, nodes, edges, milestone completion, skill flags and notes migrate. Original weeks map to eight project hours per week, which you can adjust. The legacy frontend source is preserved under `legacy/`.

## Source map

```text
veyro/
  app.py                   Flask initialization and local entry point
  database.py              SQLite initialization, transactions and record storage
  routes.py                REST endpoints for projects, records, settings and backups
  services/
    catalog.py             Blueprint library
    generator.py           Project generation and zero-budget choices
    insights.py            Feasibility, progress, budget and mentor calculations
    rescue.py              Recovery scope and checklist
    exporter.py            Editable document generation
    migration.py           Original workspace backup import
    validation.py          Schema and cross-record validation
  templates/index.html     Application shell
  static/
    app.js                 Navigation, user actions and persistence
    ui.js                  Accessible controls and shared helpers
    pages.js               Home, library, settings and rescue views
    wizard.js              Guided project creation and preview
    workspace.js           Workspace editors, diagram and export studio
    style.css              Responsive light and dark themes
    assets/                Local SVG brand and illustration
  tests/                   Standard-library Python tests
  legacy/                  Original frontend and its JavaScript smoke tests
  MANUAL_TESTS.md           End-to-end acceptance checklist
  requirements.txt
```

Projects have stable IDs and revision numbers. Child records are stored in separate tables, each linked to the parent project by a cascading foreign key. Project changes commit as a transaction. The service validates references, rejects cycles in task dependencies and removes invalid links when deleting linked records.

## REST API

All routes below use the `/api` prefix. Bodies and responses are JSON. A successful create returns 201. Project deletion returns 204. Invalid input returns 400, missing records return 404, and a stale project revision returns 409.

| Route | Methods | Purpose |
| --- | --- | --- |
| `/projects` | GET, POST | List or create projects |
| `/preview` and `/projects/generate` | POST | Preview without saving or generate and save |
| `/projects/<id>` | GET, PUT, DELETE | Read, edit or remove a project |
| `/projects/<id>/duplicate`, `/projects/<id>/archive` | POST | Copy or toggle archive status |
| `/projects/<id>/<collection>` | GET, POST | List or create child records |
| `/projects/<id>/<collection>/<record>` | PUT, DELETE | Edit or delete a child record |
| `/projects/<id>/architecture`, `mentor`, `feasibility`, `documents` | GET | Read computed workspace views under the project |
| `/templates`, `/backup` | GET | Template catalog or workspace JSON |
| `/import`, `/rescue` | POST | Import a backup or preview a recovery plan |
| `/settings` | GET, PUT | Read or update preferences |

Collections are `resources`, `skills`, `tasks`, `milestones`, `nodes`, `connections`, `expenses` and `notes`. To reorder tasks, PUT the ordered task array and current revision to the project endpoint.

## Tests

```powershell
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
```

On macOS or Linux, use `.venv/bin/python -m unittest discover -s tests -v`. Tests use temporary databases. See `MANUAL_TESTS.md` for the browser checklist.

## Scope

This is a localhost release covering Phases 1 and 2. Authentication, synchronization, hosting and collaboration belong to later phases. The mentor uses deterministic rules. The diagram shows conceptual relationships. Feasibility, effort and cost estimates should be reviewed against the actual build.

