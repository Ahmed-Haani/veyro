import { state, esc, field, form, title, money } from "./ui.js";
let step = 0,
  draft = {},
  preview = null;
export function previewInput() {
  return step === 2 ? draft : null;
}
export function setPreview(p) {
  preview = p;
}
export function start(key) {
  const t = state.templates.find((t) => t.key === key);
  step = 0;
  preview = null;
  draft = {
    name: t?.name || "",
    idea: t?.idea || "",
    template: t?.key ?? "",
    category: t?.category || "Custom",
    level: "Beginner",
    team: "Individual",
    budget: 0,
    hours: 12,
    known: "",
    equipment: "",
    outcome: "",
    zero: true,
    currency: state.settings.currency,
  };
}
export function wizard() {
  const d = draft;
  const sections = ["Your idea", "Your resources", "Review your plan"];
  let fields = "";
  if (step === 0)
    fields =
      field("name", "Project name (optional)", d.name) +
      field("idea", "What would you like to build?", d.idea, "area") +
      "<small>Still exploring? Leave the idea blank and choose an area below.</small>" +
      field(
        "category",
        "Project area",
        d.category,
        "select",
        state.categories,
      ) +
      field("outcome", "What would a successful demo show?", d.outcome);
  if (step === 1)
    fields =
      field("level", "Experience level", d.level, "select", [
        "Beginner",
        "Intermediate",
        "Advanced",
      ]) +
      field("team", "Who is building?", d.team, "select", [
        "Individual",
        "Team",
      ]) +
      field("hours", "Available hours", d.hours, "positive", [], true) +
      field(
        "budget",
        "Available budget (" + d.currency + ")",
        d.budget,
        "number",
      ) +
      field("zero", "Plan without purchases", d.zero, "check") +
      field("known", "Skills you know (comma-separated)", d.known) +
      field(
        "equipment",
        "Tools and equipment you own (comma-separated)",
        d.equipment,
      );
  if (step === 2)
    fields = `<h3>${esc(preview?.name || d.name || d.idea || "Suggested project")}</h3><p>${esc(d.idea || "Veyro will select a local blueprint for your project area.")}</p><p>${esc(d.category)} · ${esc(d.level)} · ${esc(d.team)}</p><p>${d.hours} hours available · ${money(d.zero ? 0 : d.budget, d.currency)} budget</p><p>Goal: ${esc(d.outcome || preview?.outcome || "Use the suggested demonstration goal.")}</p>`;
  if (step === 2 && preview)
    fields +=
      "<h3>Planned resources</h3><p>" +
      preview.resources.map((r) => esc(r.name)).join(", ") +
      "</p><h3>Build steps</h3><ol>" +
      preview.tasks.map((t) => "<li>" + esc(t.name) + "</li>").join("") +
      "</ol>";
  return (
    title("New project") +
    `<div class="panel narrow"><span class="eyebrow">STEP ${step + 1} OF 3</span><h2>${sections[step]}</h2><div class="step">${sections.map((_, i) => `<span class="${i <= step ? "on" : ""}"></span>`).join("")}</div>${form("wizard", fields, step === 2 ? "Create project" : "Next →", step ? '<button type="button" data-action="back">Back</button>' : "")}</div>`
  );
}
export function advance(values) {
  Object.assign(draft, values);
  if (step === 2) return draft;
  step++;
  return null;
}
export function back(values) {
  Object.assign(draft, values);
  step = Math.max(0, step - 1);
}
