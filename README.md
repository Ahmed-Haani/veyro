# Veyro — Student Engineering Project OS

A free, local-first planning workspace that helps students turn a project idea into a documented engineering project. Independent student project.

## Run

1. Extract the ZIP and open the extracted folder in VS Code.
2. Right-click `index.html` and choose **Open with Live Server**. No dependencies or backend are required.
3. Create a project or explore the sample project.

## V1.1 — Guided experience

- Start with a project type or sample project.
- Six clear project steps, next-step suggestions and optional advanced details.
- Light and dark theme preference saved locally.
- Existing project data and JSON backup format retained. The legacy storage keys are intentionally unchanged to preserve existing projects and theme preferences on the same browser origin.

## Features

- Multiple local projects, editable briefs and measurable goals.
- Six rule-based planning checks: problem, goal, budget, time, self-reported skills and architecture.
- Searchable resource catalogue and custom resources, editable prices and quantities, CSV bill of materials.
- Category-based skill checklist and milestone tracker.
- Editable block names via removal/recreation, directed connections and automatic layout, SVG export.
- Project notes, Markdown report and text portfolio draft.
- LocalStorage persistence and JSON backup/import (import replaces current workspace after confirmation).

## Structure

- `index.html` — dashboard shell
- `css/style.css` — responsive light/dark amber interface
- `js/components.js` — sample catalogue and suggested skills
- `js/engine.js` — calculation and report functions
- `js/app.js` — UI, events, persistence and exports
- `tests/engine.test.js` — Node assertion tests, optional developer tooling

## Tests

Run `node tests/engine.test.js` if Node.js is installed. Node is not needed to use the application. In the browser, create a project, add a resource, change its quantity, add and connect blocks, mark a milestone, export a report and reload to verify persistence.

## Limitations

This is a planning aid, not circuit simulation, electrical compatibility certification, live component pricing, or verified skill assessment. All prices are illustrative/user-editable. The diagram is a conceptual system block diagram, with automatic layout rather than freeform drag-and-drop. Time is estimated by adding task durations sequentially. Projects stay in the browser; back them up before clearing browser data. No cloud synchronization or AI service is included. Unsaved form edits must be saved before navigation.

## Publish

Push the project to a public GitHub repository and enable GitHub Pages from `main` / `(root)`. The app uses relative paths and does not need a server-side runtime. 
