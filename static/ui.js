export const $ = (selector) => document.querySelector(selector);
export const esc = (x) =>
  String(x ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
export const state = {
  projects: [],
  templates: [],
  categories: [],
  settings: {},
  p: null,
  tab: "Overview",
  page: "Home",
};
export async function api(path, method = "GET", data) {
  const response = await fetch("/api/" + path, {
    method,
    headers: data ? { "Content-Type": "application/json" } : {},
    body: data ? JSON.stringify(data) : undefined,
  });
  if (response.status === 204) return;
  const json = await response.json();
  if (!response.ok) throw Error(json.error || "Request failed.");
  return json;
}
let timer;
export function notify(message) {
  const el = $("#toast");
  el.textContent = message;
  el.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => (el.hidden = true), 4200);
}
export function modal(html) {
  $("#dialogbody").innerHTML = html;
  if (!$("#dialog").open) $("#dialog").showModal();
}
export function button(label, action, id = "", cls = "") {
  return `<button class="${esc(cls)}" data-action="${esc(action)}" data-id="${esc(id)}">${esc(label)}</button>`;
}
export const title = (heading, desc = "", action = "") =>
  `<div class="top"><div><h1>${esc(heading)}</h1>${desc ? `<p>${esc(desc)}</p>` : ""}</div>${action}</div>`;
export const stats = (items) =>
  `<div class="stats">${items.map(([label, val]) => `<div class="stat"><small>${esc(label)}</small><strong>${esc(val)}</strong></div>`).join("")}</div>`;
export const bar = (n) =>
  `<div class="bar" role="progressbar" aria-label="Progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${n}"><span style="width:${n}%"></span></div>`;
export const money = (n, c = state.p?.currency || "INR") =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: c,
    maximumFractionDigits: 2,
  }).format(n);
export function field(
  key,
  label,
  value = "",
  type = "text",
  options = [],
  required = false,
) {
  const attrs = `name="${esc(key)}" ${required ? "required" : ""}`;
  if (type === "check")
    return `<label class="tick"><input type="checkbox" ${attrs} ${value ? "checked" : ""}>${esc(label)}</label>`;
  let control;
  if (type === "select")
    control = `<select ${attrs}>${options
      .map((o) => {
        const [v, l] = Array.isArray(o) ? o : [o, o];
        return `<option value="${esc(v)}" ${String(v) === String(value) ? "selected" : ""}>${esc(l)}</option>`;
      })
      .join("")}</select>`;
  else if (type === "area")
    control = `<textarea ${attrs}>${esc(value)}</textarea>`;
  else
    control = `<input ${attrs} type="${type === "positive" ? "number" : type}" value="${esc(value)}" ${["number", "positive"].includes(type) ? `min="${type === "positive" ? 0.01 : 0}" step="any"` : ""} ${key === "name" ? 'maxlength="250"' : ""}>`;
  return `<label>${esc(label)}${control}</label>`;
}
export function values(form) {
  const result = {};
  for (const el of form.elements)
    if (el.name)
      result[el.name] =
        el.type === "checkbox"
          ? el.checked
          : el.type === "number"
            ? Number(el.value)
            : el.value.trim();
  return result;
}
export function form(id, fields, label = "Save changes", extra = "") {
  return `<form class="fields" data-form="${esc(id)}">${fields}<div class="actions">${extra}<button class="primary" type="submit">${esc(label)}</button></div></form>`;
}
export function download(name, data, type) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
const paths = {
  Home: "M3 10l9-7 9 7v11h-6v-7H9v7H3z",
  "My projects": "M3 6h7l2 3h9v11H3z",
  Templates: "M3 4h7v7H3zM14 4h7v7h-7zM3 15h7v6H3zM14 15h7v6h-7z",
  "Project rescue": "M4 12a8 8 0 1 0 3-6M3 3v6h6",
  Settings: "M3 7h18M3 17h18M8 4v6M16 14v6",
};
export const icon = (name) =>
  `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name] || paths["My projects"]}"/></svg>`;
