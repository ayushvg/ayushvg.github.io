// Anonymous, read-only access. Only public metadata is rendered, never README HTML.
(() => {
  const owner = "ayushvg",
    interval = 300000;
  const list = document.getElementById("repo-list"),
    status = document.getElementById("repo-status");
  const more = document.getElementById("more-projects"),
    refresh = document.getElementById("refresh-projects");
  let projects = [],
    limit = 4,
    running = false,
    checked = 0,
    signature = "";
  function el(tag, text, cls) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  }
  function render(append = false) {
    const first = append ? list.childElementCount : 0;
    if (!append) list.replaceChildren();
    for (const repo of projects.slice(first, limit)) {
      const card = el("div", null, "repo-entry"),
        link = el("a", null, "repo-link");
      link.href =
        "https://github.com/" + owner + "/" + encodeURIComponent(repo.name);
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.append(
        el("h3", repo.name.replace(/[-_]+/g, " ").trim() || repo.name),
      );
      if (repo.description) link.append(el("p", repo.description));
      const meta = el("div", null, "repo-meta");
      if (repo.fork) meta.append(el("b", "Fork"));
      if (repo.archived) meta.append(el("b", "Archived"));
      if (meta.childElementCount) link.append(meta);
      card.append(link);
      list.append(card);
    }
    more.hidden = limit >= projects.length;
    if (append)
      list.children[first]?.querySelector("a").focus({ preventScroll: true });
    window.ScrollTrigger?.refresh();
    window.dispatchEvent(new Event("scroll"));
  }
  async function sync() {
    if (running || document.hidden) return;
    running = true;
    refresh.disabled = true;
    if (!signature) status.textContent = "Loading public projects…";
    const controller = new AbortController(),
      timer = setTimeout(() => controller.abort(), 15000);
    try {
      const all = new Map();
      for (let page = 1; ; page++) {
        const url =
          "https://api.github.com/users/" +
          owner +
          "/repos?type=owner&sort=updated&direction=desc&per_page=100&page=" +
          page;
        const res = await fetch(url, {
          signal: controller.signal,
          credentials: "omit",
          cache: "no-store",
          referrerPolicy: "no-referrer",
        });
        if (!res.ok) throw new Error(String(res.status));
        const batch = await res.json();
        if (!Array.isArray(batch)) throw new Error("Invalid result");
        for (const repo of batch) {
          if (
            repo.private !== false ||
            repo.owner?.login?.toLowerCase() !== owner
          )
            continue;
          const name = repo.name.toLowerCase();
          if (
            name === owner ||
            name === owner + ".github.io" ||
            repo.topics?.includes("portfolio-hide")
          )
            continue;
          all.set(repo.id, repo);
        }
        if (batch.length < 100) break;
      }
      const next = [...all.values()];
      const key = JSON.stringify(
        next.map((r) => [r.id, r.name, r.description, r.fork, r.archived]),
      );
      if (signature !== key) {
        const focus = list.contains(document.activeElement)
          ? document.activeElement.href
          : null;
        projects = next;
        render();
        signature = key;
        if (focus)
          Array.from(list.querySelectorAll("a"))
            .find((el) => el.href === focus)
            ?.focus({ preventScroll: true });
      }
      status.textContent = projects.length
        ? ""
        : "No public projects to display yet.";
    } catch {
      status.textContent = projects.length
        ? "Showing the last loaded projects. GitHub refresh unavailable."
        : "Projects couldn’t load here. View the repositories on GitHub above or try Refresh.";
    } finally {
      clearTimeout(timer);
      checked = Date.now();
      running = false;
      refresh.disabled = false;
    }
  }
  more.onclick = () => {
    limit += 4;
    render(true);
  };
  refresh.hidden = false;
  refresh.onclick = sync;
  const check = () => {
    if (Date.now() - checked >= interval) sync();
  };
  document.addEventListener("visibilitychange", check);
  setInterval(check, 15000);
  sync();
})();
