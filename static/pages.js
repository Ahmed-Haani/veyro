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
  icon,
} from "./ui.js";
export let filters = {
  q: "",
  category: "All categories",
  status: "All statuses",
  list: false,
  template: "",
  templateCategory: "All categories",
};
const status = (p) =>
  p.archived ? "Archived" : p.progress === 100 ? "Completed" : "In progress";
export function cards(projects) {
  return projects.length
    ? `<div class="grid ${filters.list ? "list" : ""}">${projects.map((p) => `<article class="card"><span class="projecticon">${icon("My projects")}</span><small>${esc(p.category)} · ${status(p)}</small><h3>${esc(p.name)}</h3><small>${money(p.budget, p.currency)} budget · ${new Date(p.updated).toLocaleDateString()}</small>${bar(p.progress)}<small>${p.progress}% ready</small><div class="actions">${btn("Open project", "open", p.id)}${btn("Options", "options", p.id, "quiet")}</div></article>`).join("")}</div>`
    : '<div class="empty"><h3>No projects here yet</h3><p>Create a project or choose another filter.</p></div>';
}
export function projectResults() {
  return cards(
    s.projects.filter(
      (p) =>
        p.name.toLowerCase().includes(filters.q.toLowerCase()) &&
        (filters.category === "All categories" ||
          p.category === filters.category) &&
        (filters.status === "All statuses" || status(p) === filters.status),
    ),
  );
}
export function home() {
  const active = s.projects.filter((p) => !p.archived),
    recent = active.find((p) => p.progress < 100);
  return (
    title(
      "Workspace overview",
      "From vision to reality.",
      btn("+ New project", "new", "", "primary"),
    ) +
    `<section class="hero"><div><small class="eyebrow">PROJECT STUDIO</small><h2>${recent ? "Continue your build" : "What will you build?"}</h2><p>${recent ? esc(recent.name) : "Start with an idea. Find the tools, skills and steps to bring it to life."}</p>${recent ? btn("Resume project →", "open", recent.id) : btn("Explore templates →", "go", "Templates")}</div></section>` +
    stats([
      ["Total projects", s.projects.length],
      ["In progress", active.filter((p) => p.progress < 100).length],
      ["Completed", active.filter((p) => p.progress === 100).length],
      ["Archived", s.projects.length - active.length],
    ]) +
    `<div class="row"><h2>Recent projects</h2>${btn("View all →", "go", "My projects", "quiet")}</div>${s.projects.length ? cards(s.projects.slice(0, 3)) : `<div class="panel"><h3>Start your first project</h3><p>Choose your goal and Veyro will draft a checklist you can edit.</p>${btn("Create a project", "new")}</div>`}`
  );
}
export function projects() {
  return (
    title(
      "My projects",
      "Track your projects from the first idea to the final demo.",
      btn("+ New project", "new", "", "primary"),
    ) +
    `<div class="tools"><input aria-label="Search projects" id="query" placeholder="Search projects…" value="${esc(filters.q)}">${field("categoryFilter", "Category", filters.category, "select", ["All categories", ...s.categories])}${field("statusFilter", "Status", filters.status, "select", ["All statuses", "In progress", "Completed", "Archived"])}${btn(filters.list ? "Grid view" : "List view", "layout")}</div><div id="results">${projectResults()}</div>`
  );
}
export function templateResults() {
  return (
    s.templates
      .filter(
        (t) =>
          (filters.templateCategory === "All categories" ||
            t.category === filters.templateCategory) &&
          (t.name + " " + t.category)
            .toLowerCase()
            .includes(filters.template.toLowerCase()),
      )
      .map(
        (t) =>
          `<article class="card"><span class="badge">${esc(t.category)}</span><h3>${esc(t.name)}</h3><p>${esc(t.idea)}</p>${btn("Use template →", "template", t.key)}</article>`,
      )
      .join("") || "<p>No matching templates.</p>"
  );
}
export function templates() {
  return (
    title("Template library", "Pick a starting point and make it your own.") +
    `<div class="tools"><input id="templateQuery" aria-label="Search templates" placeholder="Find a template…" value="${esc(filters.template)}">${field("templateCategory", "Category", filters.templateCategory, "select", ["All categories", ...s.categories])}</div><div class="grid" id="templateResults">${templateResults()}</div>`
  );
}
export function settings() {
  let v = s.settings;
  return (
    title("Workspace settings") +
    `<div class="narrow panel">${form("settings", field("theme", "Appearance", v.theme, "select", ["light", "dark"]) + field("currency", "Default project currency", v.currency, "select", ["INR", "USD", "EUR"]) + field("compact", "Compact rows", v.compact, "check"))}<p>Currency applies to new projects. Enter your own prices outside INR.</p>${btn("Reset preferences", "reset")}</div><div class="narrow panel"><h2>Local project data</h2><p>Back up every project, or import projects as new copies.</p><div class="tools">${btn("Export workspace", "backup")}${btn("Import JSON", "import")}</div></div>`
  );
}
export function rescue() {
  return (
    title(
      "Project rescue",
      "Recover a stalled project with a smaller, testable goal.",
    ) +
    (s.projects.length
      ? `<div class="narrow panel">${form(
          "rescue",
          field(
            "project",
            "Which project?",
            s.p?.id,
            "select",
            s.projects.map((p) => [p.id, p.name]),
          ) +
            field("progress", "What already works?", "", "area", [], true) +
            field("problem", "What stopped you?", "", "area", [], true) +
            field("difficulty", "Which part is difficult?") +
            field("resources", "What can you still use?") +
            field("hours", "Hours remaining", 4, "positive", [], true),
          "Preview recovery plan",
        )}</div><div id="recovery"></div>`
      : '<div class="empty">Create or import a project to plan its recovery.</div>')
  );
}
