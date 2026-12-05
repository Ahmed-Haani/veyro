import {
  $,
  state as s,
  esc,
  api,
  notify,
  modal,
  button as btn,
  values,
  download,
  icon,
} from "./ui.js";
import {
  filters,
  home,
  projects,
  templates,
  settings,
  rescue,
  projectResults,
  templateResults,
} from "./pages.js";
import {
  start,
  wizard,
  advance,
  back,
  previewInput,
  setPreview,
} from "./wizard.js";
import {
  tabs,
  workspace,
  editRow,
  detailsForm,
  diagram,
  docType,
  selectDoc,
} from "./workspace.js";

const pages = {
  Home: home,
  "My projects": projects,
  Templates: templates,
  "Project rescue": rescue,
  Settings: settings,
  "New project": wizard,
  Project: workspace,
};
const navigation = Object.keys(pages).slice(0, 5);
let pendingConfirm,
  recoveryPlan,
  queue = Promise.resolve();
function run(fn) {
  queue = queue.then(fn).catch((e) => {
    notify(e.message);
    if ($("#dialog").open) {
      let msg = $("#dialogError");
      if (!msg) {
        msg = document.createElement("p");
        msg.id = "dialogError";
        msg.setAttribute("role", "alert");
        $("#dialogbody").prepend(msg);
      }
      msg.textContent = e.message;
    }
    console.error(e.message);
  });
}
const close = () => $("#dialog").close();
function appearance() {
  document.documentElement.dataset.theme = s.settings.theme;
  document.body.classList.toggle("compact", s.settings.compact);
}
async function refresh() {
  s.projects = await api("projects");
}
function render() {
  $("#main").innerHTML = pages[s.page]();
  $("#crumb").textContent = s.page === "Project" ? s.p.name : s.page;
  $("#nav").innerHTML = navigation
    .map(
      (n) =>
        `<a href="#${encodeURIComponent(n)}" class="${s.page === n || (s.page === "Project" && n === "My projects") ? "active" : ""}">${icon(n)}${n}</a>`,
    )
    .join("");
  document.title = (s.page === "Project" ? s.p.name : s.page) + " · Veyro";
}
async function route() {
  let [page = "Home", id, tab] = location.hash
    .slice(1)
    .split("/")
    .map(decodeURIComponent);
  if (!Object.hasOwn(pages, page)) page = "Home";
  if (page === "Project") {
    if (!s.projects.some((p) => p.id === id)) {
      go("My projects");
      return;
    }
    s.p = await api("projects/" + id);
    s.tab = tabs.includes(tab) ? tab : "Overview";
  }
  s.page = page;
  document.body.classList.remove("mobileopen");
  render();
  window.scrollTo(0, 0);
}
function go(page, id, tab) {
  const dest = [page, id, tab]
    .filter(Boolean)
    .map(encodeURIComponent)
    .join("/");
  if (location.hash === "#" + dest) render();
  else location.hash = dest;
}
async function patch(fields) {
  const updated = await api("projects/" + s.p.id, "PUT", {
    ...fields,
    revision: s.p.revision,
  });
  s.p = updated;
  await refresh();
}
function confirmAction(heading, message, fn) {
  pendingConfirm = fn;
  modal(
    `<h2>${esc(heading)}</h2><p>${esc(message)}</p><div class="actions">${btn("Cancel", "close")}${btn("Confirm", "confirm", "", "primary")}</div>`,
  );
}
function options(id) {
  const p = s.projects.find((x) => x.id === id);
  modal(
    `<h2>${esc(p.name)}</h2><div class="fields">${btn("Edit details", "projectDetails", id)}${btn("Duplicate project", "duplicate", id)}${btn(p.archived ? "Restore project" : "Archive project", "archive", id)}${btn("Delete project", "deleteProject", id)}${btn("Close", "close")}</div>`,
  );
}
function palette() {
  modal(
    '<h2>Command palette</h2><input id="commands" aria-label="Find command or project" placeholder="Type a command or project name…"><div id="commandList"></div>',
  );
  showCommands("");
  $("#commands").focus();
}
function showCommands(q) {
  const actions = [
    ["Create project", "new"],
    ["Search projects", "searchProjects"],
    ["Toggle theme", "theme"],
    ...navigation.map((n) => [n, "go", n]),
    ...s.projects.map((p) => ["Open " + p.name, "open", p.id]),
  ];
  if (s.p)
    actions.push(
      ...tabs.map((t) => [t === "Export" ? "Export project" : t, "tab", t]),
    );
  $("#commandList").innerHTML =
    actions
      .filter(([n]) => n.toLowerCase().includes(q.toLowerCase()))
      .map(([n, a, id]) => btn(n, a, id || "", "option"))
      .join("") || "<p>No matches.</p>";
}
function backupFile(name, projects) {
  download(
    name + ".json",
    JSON.stringify({ format: "veyro-2", projects }, null, 2),
    "application/json",
  );
}
function safeCell(value) {
  let text = String(value);
  if (/^\s*[=+@-]/.test(text)) text = "'" + text;
  return '"' + text.replaceAll('"', '""') + '"';
}
async function action(a, id) {
  if (a.startsWith("edit:")) return editRow(a.slice(5), id);
  if (a.startsWith("delete:")) {
    const table = a.slice(7);
    return confirmAction(
      "Delete this item?",
      table === "tasks"
        ? "Linked milestones and prerequisite references will also be removed."
        : table === "nodes"
          ? "Connections to this block will also be removed."
          : "This removes the item from this project.",
      async () => {
        s.p = await api(
          "projects/" + s.p.id + "/" + table + "/" + encodeURIComponent(id),
          "DELETE",
        );
        await refresh();
        render();
      },
    );
  }
  if ($("#dialog").open && !["confirm", "close"].includes(a)) close();
  switch (a) {
    case "menu":
      document.body.classList.toggle(
        innerWidth <= 760 ? "mobileopen" : "collapsed",
      );
      break;
    case "go":
      go(id);
      break;
    case "new":
    case "template":
      start(a === "template" ? id : undefined);
      go("New project");
      break;
    case "back":
      back(values($("[data-form=wizard]")));
      render();
      break;
    case "open":
      go("Project", id, "Overview");
      break;
    case "tab":
      go("Project", s.p.id, id);
      break;
    case "options":
      options(id);
      break;
    case "details":
      detailsForm();
      break;
    case "projectDetails":
      s.p = await api("projects/" + id);
      detailsForm();
      break;
    case "duplicate": {
      const p = await api("projects/" + id + "/duplicate", "POST");
      await refresh();
      go("Project", p.id);
      notify("Project duplicated.");
      break;
    }
    case "archive":
      await api("projects/" + id + "/archive", "POST");
      await refresh();
      if (s.p?.id === id) s.p = await api("projects/" + id);
      render();
      break;
    case "deleteProject":
      confirmAction(
        "Delete project?",
        "This deletes the project and all its records. Export a backup to keep a copy.",
        async () => {
          await api("projects/" + id, "DELETE");
          await refresh();
          if (s.p?.id === id) s.p = null;
          go("My projects");
          notify("Project deleted.");
        },
      );
      break;
    case "close":
      close();
      break;
    case "confirm": {
      const fn = pendingConfirm;
      pendingConfirm = null;
      close();
      if (fn) await fn();
      break;
    }
    case "theme":
      s.settings = await api("settings", "PUT", {
        theme: s.settings.theme === "dark" ? "light" : "dark",
      });
      appearance();
      if (s.page === "Settings") render();
      break;
    case "layout":
      filters.list = !filters.list;
      render();
      break;
    case "searchProjects":
      go("My projects");
      setTimeout(() => $("#query")?.focus(), 80);
      break;
    case "palette":
      palette();
      break;
    case "reset":
      confirmAction(
        "Reset preferences?",
        "Restore light appearance, INR and comfortable row spacing.",
        async () => {
          s.settings = await api("settings", "PUT", {
            theme: "light",
            currency: "INR",
            compact: false,
          });
          appearance();
          render();
        },
      );
      break;
    case "backup":
      download(
        "veyro-workspace.json",
        JSON.stringify(await api("backup"), null, 2),
        "application/json",
      );
      break;
    case "import":
      $("#importfile").click();
      break;
    case "projectBackup":
      backupFile(s.p.name, [s.p]);
      break;
    case "csv": {
      const lines = [
        [
          "Name",
          "Type",
          "Quantity",
          "Unit cost",
          "Currency",
          "Owned",
          "Optional",
        ],
        ...s.p.resources.map((r) => [
          r.name,
          r.kind,
          r.qty,
          r.cost,
          s.p.currency,
          r.owned,
          r.optional,
        ]),
      ];
      download(
        "resources.csv",
        "\uFEFF" + lines.map((row) => row.map(safeCell).join(",")).join("\r\n"),
        "text/csv",
      );
      break;
    }
    case "svg":
      download("architecture.svg", diagram(s.p), "image/svg+xml");
      break;
    case "document":
      download(
        docType +
          (["Portfolio", "LinkedIn", "Summary"].includes(docType)
            ? ".txt"
            : ".md"),
        s.p.documents[docType],
        "text/plain",
      );
      break;
    case "print": {
      const el = document.createElement("article");
      el.className = "print";
      el.textContent = s.p.documents[docType];
      document.body.append(el);
      window.print();
      el.remove();
      break;
    }
    case "regenerate":
      confirmAction(
        "Regenerate this draft?",
        "Replace this document’s edits with a fresh draft from the current project.",
        async () => {
          const drafts = { ...s.p.drafts };
          delete drafts[docType];
          await patch({ drafts });
          render();
        },
      );
      break;
    case "up":
    case "down": {
      const tasks = [...s.p.tasks],
        i = tasks.findIndex((t) => t.id === id),
        j = i + (a === "up" ? -1 : 1);
      if (j < 0 || j >= tasks.length) return;
      [tasks[i], tasks[j]] = [tasks[j], tasks[i]];
      await patch({ tasks });
      render();
      break;
    }
    case "applyRescue": {
      const r = recoveryPlan;
      const p = await api("projects/" + r.id);
      if (p.revision !== r.revision)
        throw Error("The project changed. Preview a fresh recovery plan.");
      const notes = [
        ...p.notes,
        {
          id: crypto.randomUUID(),
          name: "Recovery plan",
          description: r.scope + "\n" + r.alternative,
        },
      ];
      const retained = p.tasks
          .filter((t) => t.done)
          .map((t) => ({ ...t, depends: "" })),
        ids = new Set(retained.map((t) => t.id));
      await api("projects/" + p.id, "PUT", {
        revision: p.revision,
        tasks: [...retained, ...r.tasks],
        milestones: p.milestones.filter((m) => ids.has(m.task)),
        notes,
        hours: r.hours,
        outcome: r.scope,
      });
      await refresh();
      go("Project", p.id, "Build checklist");
      notify("Recovery plan applied.");
      break;
    }
  }
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-action]");
  if (b) {
    e.preventDefault();
    const { action: a, id = "" } = b.dataset;
    run(() => action(a, id));
  }
});
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    palette();
  }
  if (e.key === "Enter" && e.target.matches("g[data-action]")) {
    e.preventDefault();
    run(() => action(e.target.dataset.action, e.target.dataset.id));
  }
  if (e.key === "Enter" && e.target.id === "commands")
    $("#commandList button")?.click();
  if (e.key === "Escape") document.body.classList.remove("mobileopen");
});
document.addEventListener("input", (e) => {
  if (
    e.target.name === "budget" &&
    s.page === "New project" &&
    Number(e.target.value) > 0
  )
    $("[name=zero]").checked = false;
  if (e.target.id === "query") {
    filters.q = e.target.value;
    $("#results").innerHTML = projectResults();
  }
  if (e.target.id === "templateQuery") {
    filters.template = e.target.value;
    $("#templateResults").innerHTML = templateResults();
  }
  if (e.target.id === "commands") showCommands(e.target.value);
});
document.addEventListener("change", (e) => {
  const el = e.target;
  if (el.name === "categoryFilter" || el.name === "statusFilter") {
    filters[el.name === "statusFilter" ? "status" : "category"] = el.value;
    $("#results").innerHTML = projectResults();
    return;
  }
  if (el.name === "templateCategory") {
    filters.templateCategory = el.value;
    $("#templateResults").innerHTML = templateResults();
    return;
  }
  if (el.name === "docType") {
    const v = el.value;
    run(() => {
      selectDoc(v);
      render();
    });
    return;
  }
  if (el.id === "draft") {
    const text = el.value,
      type = docType;
    run(async () => {
      await patch({ drafts: { ...s.p.drafts, [type]: text } });
      notify("Draft saved.");
    });
    return;
  }
  if (el.dataset.toggle) {
    const table = el.dataset.toggle,
      id = el.dataset.id,
      flag = table === "resources" ? "owned" : "done",
      checked = el.checked;
    run(async () => {
      await patch({
        [table]: s.p[table].map((r) =>
          r.id === id ? { ...r, [flag]: checked } : r,
        ),
      });
      render();
    });
    return;
  }
  if (el.id === "importfile" && el.files.length) {
    const file = el.files[0];
    el.value = "";
    run(async () => {
      if (file.size > 16 * 1024 * 1024)
        throw Error("Choose a backup below 16 MB.");
      const data = JSON.parse(await file.text());
      const reply = await api("import", "POST", data);
      await refresh();
      go("My projects");
      notify("Imported " + reply.ids.length + " projects.");
    });
  }
});
document.addEventListener("submit", (e) => {
  const f = e.target;
  if (!f.dataset.form) return;
  e.preventDefault();
  const data = values(f),
    id = f.dataset.form;
  if (f.dataset.busy) return;
  f.dataset.busy = "true";
  run(async () => {
    try {
      switch (id) {
        case "wizard": {
          const draft = advance(data);
          if (draft) {
            const p = await api("projects/generate", "POST", draft);
            await refresh();
            go("Project", p.id);
            notify("Project created.");
          } else {
            if (previewInput())
              setPreview(await api("preview", "POST", previewInput()));
            render();
          }
          break;
        }
        case "settings":
          s.settings = await api("settings", "PUT", data);
          appearance();
          render();
          notify("Preferences saved.");
          break;
        case "details":
          if (data.zero) data.budget = 0;
          await patch(data);
          close();
          render();
          notify("Details saved.");
          break;
        case "row": {
          const { _table, _id, ...row } = data;
          const path =
            "projects/" +
            s.p.id +
            "/" +
            _table +
            (_id ? "/" + encodeURIComponent(_id) : "");
          s.p = await api(path, _id ? "PUT" : "POST", row);
          await refresh();
          close();
          render();
          notify("Saved.");
          break;
        }
        case "rescue": {
          const p = await api("projects/" + data.project);
          const result = await api("rescue", "POST", data);
          recoveryPlan = {
            ...result,
            id: p.id,
            revision: p.revision,
            hours: data.hours,
          };
          $("#recovery").innerHTML =
            `<div class="panel narrow section"><h2>Recovery preview</h2><p>${esc(result.scope)}</p><ol>${result.tasks.map((t) => `<li><b>${esc(t.name)}</b> · ${t.hours} h<br>${esc(t.description)}</li>`).join("")}</ol><p>${esc(result.alternative)}</p><p>Applying this plan replaces unfinished tasks and their milestones. Completed tasks and other project records are retained.</p>${btn("Apply recovery plan", "applyRescue", "", "primary")}</div>`;
          break;
        }
      }
    } finally {
      delete f.dataset.busy;
    }
  });
});
window.addEventListener("hashchange", () => run(route));
run(async () => {
  const [catalog, prefs] = await Promise.all([
    api("templates"),
    api("settings"),
    refresh(),
  ]);
  Object.assign(s, catalog, { settings: prefs });
  appearance();
  start();
  await route();
});
