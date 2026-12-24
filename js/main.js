"use strict";
const rail = document.querySelector("#rail");
const sections = Array.from(document.querySelectorAll("main > section"));
const nav = document.querySelector("#navigation");
const menu = document.querySelector("#toggle");
const links = Array.from(nav.querySelectorAll("a"));
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const animated = window.gsap && window.ScrollTrigger;
const labels = links.map((link) => link.textContent.trim());
const meanings = {
  R: "Red, current section",
  Y: "Yellow, one block clear",
  YY: "Double yellow, two blocks clear",
  G: "Green, three or more blocks clear",
  idle: "Standby",
};
const NS = "http://www.w3.org/2000/svg";
const nodes = sections.map((section, i) => {
  // Each trace ends at the exact centre of its signal.
  const path = "M3 9H16L31 24H46L54 16H72";
  const link = document.createElement("a");
  link.className = "node";
  link.href = "#" + section.id;
  link.innerHTML = `<svg viewBox="0 0 72 32" aria-hidden="true">
    <circle cx="3" cy="9" r="2.5"/><path d="${path}M9 14h5l15 15h13"/><circle cx="42" cy="29" r="2"/>
    <path class="pulse" pathLength="1" d="${path}"/></svg>
    <i aria-hidden="true" class="lamp"></i><small></small>`;
  rail.append(link);
  return link;
});
rail.hidden = false;
menu.hidden = false;
function openMenu(open) {
  nav.classList.toggle("open", open);
  menu.setAttribute("aria-expanded", String(open));
  menu.textContent = open ? "Close" : "Menu";
}
menu.onclick = () => openMenu(!nav.classList.contains("open"));
document.addEventListener("click", (e) => {
  if (!menu.contains(e.target)) openMenu(false);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && nav.classList.contains("open")) {
    openMenu(false);
    menu.focus();
  }
});
document.addEventListener("focusin", (e) => {
  if (!e.target.closest("header")) openMenu(false);
});

// A visual block model. Sections ahead use hollow green standby indicators.
function aspect(index, current) {
  const gap = current - index;
  return gap < 0
    ? "idle"
    : gap === 0
      ? "R"
      : gap === 1
        ? "Y"
        : gap === 2
          ? "YY"
          : "G";
}
let current = -1;
let pulse;
function activate(index) {
  if (index === current) return;
  current = index;
  nodes.forEach((node, i) => {
    const state = aspect(i, index);
    node.dataset.state = state;
    const description = labels[i] + " · " + meanings[state];
    node.setAttribute("aria-label", description);
    node.querySelector("small").textContent = description;
    for (const el of [node, links[i]]) {
      if (i === index) el.setAttribute("aria-current", "location");
      else el.removeAttribute("aria-current");
    }
  });
  if (!animated || reduced.matches) return;
  if (pulse) {
    gsap.killTweensOf(pulse);
    gsap.set(pulse, { opacity: 0 });
  }
  pulse = nodes[index].querySelector(".pulse");
  gsap.fromTo(
    pulse,
    { opacity: 1, strokeDashoffset: 0.26 },
    {
      strokeDashoffset: -1,
      duration: 0.86,
      ease: "power1.inOut",
      onComplete: () => gsap.set(pulse, { opacity: 0 }),
    },
  );
  gsap.fromTo(
    nodes[index].querySelector(".lamp"),
    { scale: 0.85 },
    { scale: 1, duration: 0.35, ease: "power2.out" },
  );
}
function sync() {
  // Reading line handles reverse scrolling, short pages and expanded timeline rows.
  const bottom =
    window.scrollY + innerHeight >= document.documentElement.scrollHeight - 3;
  const line = Math.max(90, innerHeight * 0.35);
  let index = 0;
  sections.forEach((s, i) => {
    if (s.getBoundingClientRect().top <= line) index = i;
  });
  activate(bottom ? sections.length - 1 : index);
}
let tick;
function queueSync() {
  if (tick) return;
  tick = requestAnimationFrame(() => {
    tick = 0;
    sync();
  });
}
if (animated) {
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.create({
    trigger: "main",
    start: "top top",
    end: "bottom bottom",
    onUpdate: queueSync,
    onRefresh: queueSync,
  });
  gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
    gsap.to(".portrait img", {
      yPercent: -3,
      rotationY: 9,
      transformPerspective: 1200,
      ease: "none",
      scrollTrigger: {
        trigger: "#home",
        start: "top top",
        end: "bottom top",
        scrub: 0.4,
      },
    });
    gsap.utils.toArray(".spread .copy").forEach((el) => {
      gsap.from(el, {
        y: 16,
        opacity: 0.65,
        duration: 0.55,
        ease: "power2.out",
        scrollTrigger: { trigger: el, start: "top 95%", once: true },
      });
    });
  });
}
addEventListener("scroll", queueSync, { passive: true });
addEventListener("resize", queueSync);
addEventListener("pageshow", queueSync);
document.querySelectorAll("details").forEach((el) =>
  el.addEventListener("toggle", () => {
    if (animated) ScrollTrigger.refresh();
    queueSync();
  }),
);
document.fonts.ready.then(queueSync);
sync();

const copy = document.getElementById("copy");
if (copy) {
copy.hidden = false;
let timer;
copy.onclick = async () => {
  const address = new URL(
    document.getElementById("address").href,
  ).searchParams.get("to");
  try {
    await navigator.clipboard.writeText(address);
    copy.textContent = "Copied";
  } catch {
    window.prompt("Copy my email address", address);
  }
  clearTimeout(timer);
  timer = setTimeout(() => (copy.textContent = "Copy email"), 2600);
};
}
