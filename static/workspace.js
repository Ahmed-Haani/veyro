import {
  state as s,
  esc,
  button as btn,
  bar,
  stats,
  money,
  title,
  field,
  form,
  modal,
} from "./ui.js";
export const tabs = [
  "Overview",
  "Resources",
  "Learning",
  "Architecture",
  "Build checklist",
  "Budget",
  "Notes",
  "Export",
];
export let docType = "Report";
export const selectDoc = (v) => (docType = v);
const labels = {
  resources: "resource",
  skills: "learning step",
  tasks: "task",
  nodes: "block",
  connections: "connection",
  milestones: "milestone",
  expenses: "expense",
  notes: "note",
};
const names = {
  name: "Name",
  kind: "Type",
  qty: "Quantity",
  cost: "Unit estimate",
  owned: "Ready or already owned",
  optional: "Optional upgrade",
  alternative: "Free alternative",
  description: "Description",
  practice: "Practice activity",
  hours: "Estimated hours",
  done: "Completed",
  phase: "Phase",
  priority: "Priority",
  depends: "Prerequisite",
  task: "Completes with task",
  source: "From block",
  target: "To block",
  amount: "Actual amount",
};
const keys = {
  resources: "name kind qty cost owned optional alternative",
  skills: "name description practice hours done",
  tasks: "name description phase hours priority depends done",
  milestones: "name task",
  nodes: "name description",
  connections: "source target description",
  expenses: "name amount",
  notes: "name description",
};
export function editRow(table, id) {
  const p = s.p,
    r = p[table].find((x) => x.id === id) || {},
    list = (rows) => rows.map((x) => [x.id, x.name]);
  const opts = {
    source: list(p.nodes),
    target: list(p.nodes),
    task: list(p.tasks),
    depends: [["", "None"], ...list(p.tasks.filter((t) => t.id !== id))],
    priority: ["Normal", "High", "Low"],
    kind: ["Hardware", "Software", "Tool", "Simulation", "Equipment", "Other"],
  };
  const inputs = keys[table]
    .split(" ")
    .map((k) => {
      const type = opts[k]
        ? "select"
        : ["done", "owned", "optional"].includes(k)
          ? "check"
          : ["cost", "amount", "hours", "qty"].includes(k)
            ? "number"
            : ["description", "practice", "alternative"].includes(k)
              ? "area"
              : "text";
      const val =
        r[k] ??
        (k === "qty" ? 1 : k === "hours" ? 1 : type === "number" ? 0 : "");
      return field(
        k,
        names[k],
        val,
        type,
        opts[k],
        ["name", "qty", "amount", "task", "source", "target"].includes(k),
      );
    })
    .join("");
  modal(
    `<h2>${id ? "Edit" : "Add"} ${labels[table]}</h2>${form("row", inputs + `<input type="hidden" name="_table" value="${table}"><input type="hidden" name="_id" value="${esc(id)}">`, "Save", '<button type="button" data-action="close">Cancel</button>')}`,
  );
}
export function detailsForm() {
  const p = s.p;
  modal(
    "<h2>Project details</h2>" +
      form(
        "details",
        field("name", "Project name", p.name, "text", [], true) +
          field("idea", "Idea", p.idea, "area") +
          field("outcome", "Expected outcome", p.outcome) +
          field("category", "Category", p.category, "select", s.categories) +
          field("level", "Experience", p.level, "select", [
            "Beginner",
            "Intermediate",
            "Advanced",
          ]) +
          field("team", "Team", p.team, "select", ["Individual", "Team"]) +
          field("hours", "Hours available", p.hours, "positive", [], true) +
          field("budget", "Available budget", p.budget, "number") +
          field("zero", "Zero-budget mode", p.zero, "check"),
      ),
  );
}
export function diagram(p) {
  const coords = new Map(
    p.nodes.map((n, i) => [
      n.id,
      [130 + (i % 3) * 240, 55 + Math.floor(i / 3) * 110],
    ]),
  );
  const edges = p.connections
    .map((e) => {
      const [x, y] = coords.get(e.source),
        [u, v] = coords.get(e.target);
      const dx = u - x,
        dy = v - y,
        k = Math.min(
          dx ? 89 / Math.abs(dx) : Infinity,
          dy ? 28 / Math.abs(dy) : Infinity,
        );
      return `<path d="M${x + dx * k} ${y + dy * k} L${u - dx * k} ${v - dy * k}" stroke="#b8b1ff" stroke-width="2" marker-end="url(#tip)"><title>${esc(e.description)}</title></path>`;
    })
    .join("");
  const nodes = p.nodes
    .map((n) => {
      const [x, y] = coords.get(n.id);
      return `<g tabindex="0" role="button" data-action="edit:nodes" data-id="${esc(n.id)}" aria-label="Edit ${esc(n.name)}"><title>${esc(n.name + " · " + n.description)}</title><rect x="${x - 88}" y="${y - 28}" width="176" height="56" rx="10" fill="#393751" stroke="#9790c9"/><text x="${x}" y="${y + 4}" fill="white" text-anchor="middle" font-family="sans-serif" font-size="13">${esc(n.name.length > 23 ? n.name.slice(0, 21) + "…" : n.name)}</text></g>`;
    })
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 740 ${Math.max(110, Math.ceil(p.nodes.length / 3) * 110)}" aria-label="Project architecture"><defs><marker id="tip" markerWidth="7" markerHeight="7" refX="7" refY="3" orient="auto"><path d="M0 0L7 3L0 6" fill="#b8b1ff"/></marker></defs><rect width="100%" height="100%" fill="#191a29"/>${edges}${nodes}</svg>`;
}
function rows(table, heading, desc) {
  const p = s.p,
    items = p[table],
    node = (id) => p.nodes.find((n) => n.id === id)?.name || "",
    task = (id) => p.tasks.find((t) => t.id === id);
  const details = (r) =>
    ({
      resources: () =>
        `${r.kind} · ${r.qty} × ${money(r.cost)}${r.optional ? " · Optional" : ""}${r.alternative ? " · " + r.alternative : ""}`,
      skills: () =>
        `${r.hours} h · ${r.description}${r.practice && r.practice !== r.description ? " · Practice: " + r.practice : ""}`,
      tasks: () =>
        `${r.phase} · ${r.priority} priority · ${r.hours} h${r.depends ? " · After " + task(r.depends)?.name : ""} · ${r.description}`,
      milestones: () =>
        `${task(r.task)?.done ? "Reached" : "Pending"} · ${task(r.task)?.name}`,
      expenses: () => money(r.amount),
      notes: () => r.description,
      nodes: () => r.description,
      connections: () => r.description,
    })[table]();
  const flag = { resources: "owned", skills: "done", tasks: "done" }[table];
  return `<section class="panel"><div class="row"><h2>${heading}</h2>${btn("+ Add " + labels[table], "edit:" + table)}</div>${desc ? `<p>${esc(desc)}</p>` : ""}${items.map((r, i) => `<div class="entry">${flag ? `<input type="checkbox" aria-label="${esc(names[flag] + " · " + r.name)}" data-toggle="${table}" data-id="${esc(r.id)}" ${r[flag] ? "checked" : ""}>` : ""}<div class="body"><strong>${esc(r.name || node(r.source) + " → " + node(r.target))}</strong><small>${esc(details(r))}</small></div><div>${table === "tasks" && i > 0 ? btn("↑", "up", r.id) : ""}${table === "tasks" && i < items.length - 1 ? btn("↓", "down", r.id) : ""}${btn("Edit", "edit:" + table, r.id)} ${btn("Delete", "delete:" + table, r.id, "quiet")}</div></div>`).join("") || `<p>No ${heading.toLowerCase()} added yet.</p>`}</section>`;
}
export function workspace() {
  const p = s.p,
    i = p.insights;
  let content = "";
  switch (s.tab) {
    case "Overview":
      content =
        `<section class="hero"><div><span class="eyebrow">SUGGESTED NEXT ACTION</span><h2>${esc(i.mentor[0])}</h2><p>${esc(i.mentor[1])}</p>${btn("Go to " + i.mentor[2] + " →", "tab", i.mentor[2])}</div></section>` +
        stats([
          ["Overall completion", i.overall + "%"],
          ["Resource readiness", i.readiness + "%"],
          ["Learning progress", i.learning + "%"],
          ["Tasks completed", i.tasks + "%"],
          ["Milestones reached", i.milestones + "%"],
        ]) +
        `<div class="panel"><span class="eyebrow">PROJECT BRIEF</span><h2>${esc(p.outcome || p.name)}</h2><p>${esc(p.idea)}</p>${btn("Edit project details", "details")}</div><div class="panel"><h2>Feasibility estimate · ${i.score}%</h2><p>Six equally weighted local checks. Each passing check contributes one sixth of the score.</p>${i.checks.map(([label, ok, tip]) => `<div class="entry"><strong>${ok ? "✓" : "○"} ${esc(label)}</strong><span>${ok ? "Fits the current plan" : esc(tip)}</span></div>`).join("")}<small>Estimated work remaining: ${i.effort} h. Available: ${p.hours} h.</small></div>`;
      break;
    case "Resources":
      content = rows(
        "resources",
        "Resources",
        "Tick an item when it is ready to use. Optional items are excluded from planned spending.",
      );
      break;
    case "Learning":
      content = rows(
        "skills",
        "Learning roadmap",
        "Work from top to bottom. Tick skills you already know or have practiced.",
      );
      break;
    case "Build checklist":
      content =
        rows(
          "tasks",
          "Build checklist",
          "Use the arrows to reorder tasks. Each task can have a prerequisite.",
        ) +
        rows(
          "milestones",
          "Milestones",
          "A milestone is reached when its linked task is complete.",
        );
      break;
    case "Architecture":
      content =
        `<div class="panel"><h2>System flow</h2><p>${esc(p.idea)} Select a block to edit it.</p><div class="canvas">${diagram(p)}</div></div>` +
        rows("nodes", "Blocks") +
        rows("connections", "Connections");
      break;
    case "Budget":
      content =
        stats([
          ["Budget", money(p.budget)],
          ["Planned purchases", money(i.planned)],
          ["Actual spending", money(i.actual)],
          ["Remaining budget", money(i.remaining)],
        ]) +
        `<div class="panel"><h2>Cost comparison</h2><p>Actual spending is ${money(Math.abs(i.actual - i.planned))} ${i.actual <= i.planned ? "below" : "above"} planned purchases. ${i.utilization === null ? "The project has no spending allowance." : i.utilization + "% of the budget used."}</p>${btn("Edit budget", "details")} ${btn("Manage resources", "tab", "Resources")}</div>` +
        rows("expenses", "Expenses", "Record each actual purchase here.");
      break;
    case "Notes":
      content = rows(
        "notes",
        "Project notes",
        "Capture ideas, problems, solutions and future improvements.",
      );
      break;
    case "Export":
      content = `<div class="panel"><h2>Finish &amp; share</h2><p>Drafts use your current project data. Edits save when you leave the text field.</p>${field("docType", "Document", docType, "select", Object.keys(p.documents))}<textarea class="doc" id="draft" aria-label="Editable document">${esc(p.documents[docType])}</textarea><div class="tools">${btn("Download document", "document", "", "primary")}${btn("Print / PDF", "print")}${btn("Regenerate draft", "regenerate")}</div></div><div class="panel"><h2>Project files</h2><div class="tools">${btn("JSON backup", "projectBackup")}${btn("Resources CSV", "csv")}${btn("Architecture SVG", "svg")}</div></div>`;
      break;
  }
  return (
    title(
      p.name,
      p.category + " · " + (p.archived ? "Archived" : p.team + " project"),
      btn("Project options", "options", p.id),
    ) +
    `<div class="tabs" aria-label="Project sections">${tabs.map((t) => btn(t, "tab", t, s.tab === t ? "active" : "")).join("")}</div>${content}`
  );
}
