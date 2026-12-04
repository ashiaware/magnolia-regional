// Magnolia UI layer: scroll reveal for inner-page cards (reduced-motion safe; content never stays hidden)
(() => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !("IntersectionObserver" in window)) return;
  const targets = document.querySelectorAll(".spec-card, .doc-card, .mui-reveal");
  if (!targets.length) return;
  document.documentElement.classList.add("mui-js");
  const groups = new Map();
  targets.forEach((el) => {
    el.classList.add("mui-reveal");
    const parent = el.parentElement; const i = groups.get(parent) || 0;
    el.style.setProperty("--mui-i", String(i % 4)); groups.set(parent, i + 1);
  });
  // Once the fade finishes, hand the card back to its normal styles so hover lifts still work
  const settle = (el) => el.addEventListener("transitionend", function done(ev) {
    if (ev.target !== el || ev.propertyName !== "transform") return;
    el.classList.remove("mui-reveal", "is-in"); el.style.removeProperty("--mui-i");
    el.removeEventListener("transitionend", done);
  });
  const show = (el) => { if (!el.classList.contains("is-in")) { settle(el); el.classList.add("is-in"); } };
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
  targets.forEach((el) => io.observe(el));
  // Safety net: anything still waiting after 3s is shown (printing, odd viewports, deep links)
  setTimeout(() => targets.forEach((el) => { if (el.classList.contains("mui-reveal")) show(el); }), 3000);
})();

// ER wait-time widget: a believable demo estimate that follows the day's rhythm and drifts a little
(() => {
  const widgets = document.querySelectorAll("[data-er-wait]");
  if (!widgets.length) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const curve = (h) => 14 + 22 * Math.max(0, Math.sin(((h - 7) / 16) * Math.PI)) + (h >= 17 && h <= 22 ? 10 : 0);
  const jitter = (seed) => { const x = Math.sin(seed * 12.9898) * 43758.5453; return x - Math.floor(x); };
  const estimate = (date) => { const h = date.getHours() + date.getMinutes() / 60; const slot = Math.floor(date.getTime() / 600000);
    return Math.max(8, Math.round(curve(h) + (jitter(slot) - 0.5) * 10)); };
  let last = null, updatedAt = new Date();
  const ago = () => { const m = Math.round((Date.now() - updatedAt) / 60000); return m < 1 ? "updated just now" : `updated ${m} min ago`; };
  function countTo(el, to) {
    const from = parseInt(el.textContent, 10);
    if (reduce || isNaN(from) || from === to) { el.textContent = to; return; }
    const t0 = performance.now(), d = 700;
    const step = (t) => { const k = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(from + (to - from) * e); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  // Hourly bars for the last 12 hours: past hours in soft rose, the current hour in deep rose with its value
  const hourLabel = (h) => (h % 12 || 12) + (h < 12 ? " AM" : " PM");
  function bars(box, peakEl, now) {
    const hours = [];
    for (let i = 11; i >= 0; i--) {
      const t = new Date(now); t.setMinutes(30, 0, 0); t.setHours(t.getHours() - i);
      hours.push({ h: t.getHours(), v: i === 0 ? estimate(now) : estimate(t), now: i === 0 });
    }
    const past = hours.slice(0, -1), peak = past.reduce((a, b) => (b.v > a.v ? b : a), past[0]), low = past.reduce((a, b) => (b.v < a.v ? b : a), past[0]);
    const top = Math.max(40, Math.ceil(Math.max(...hours.map((x) => x.v)) / 20) * 20);
    const grid = [top, top / 2, 0].map((g) => `<div class="erw__grid" style="bottom:${(g / top) * 100}%"><span>${g}${g === top ? " min" : ""}</span></div>`).join("");
    const cols = hours.map((x, i) => {
      const label = (i % 3 === 0 && !x.now) ? hourLabel(x.h) : x.now ? "Now" : "";
      return `<div class="erw__col${x.now ? " is-now" : ""}${x === peak ? " is-peak" : ""}" title="${x.now ? "Now" : hourLabel(x.h)}: about ${x.v} min">
        <div class="erw__bar" style="height:${(x.v / top) * 100}%;--i:${i}">${x.now ? `<b>${x.v}</b>` : ""}</div>
        <span class="erw__x">${label}</span></div>`;
    }).join("");
    box.innerHTML = `<div class="erw__area">${grid}<div class="erw__cols">${cols}</div></div>`;
    box.setAttribute("aria-label", `Average ER wait by hour for the last 12 hours. Now about ${hours[11].v} minutes. Busiest was ${hourLabel(peak.h)} at ${peak.v} minutes; quietest was ${hourLabel(low.h)} at ${low.v} minutes.`);
    if (peakEl) peakEl.innerHTML = `<span><i class="erw__key erw__key--peak"></i>Busiest: ${hourLabel(peak.h)}, ${peak.v} min</span><span>Quietest: ${hourLabel(low.h)}, ${low.v} min</span>`;
    if (!reduce) { box.classList.add("is-growing"); requestAnimationFrame(() => requestAnimationFrame(() => box.classList.remove("is-growing"))); }
  }
  function render(first) {
    const now = new Date(), v = estimate(now);
    widgets.forEach((w) => {
      const num = w.querySelector("[data-er-min]"); if (num) countTo(num, v);
      const tr = w.querySelector("[data-er-trend]");
      if (tr && last !== null && last !== v) { const up = v > last; tr.dataset.dir = up ? "up" : "down"; tr.textContent = `${up ? "▲" : "▼"} ${Math.abs(v - last)} min`; }
      else if (tr && first) { tr.textContent = ""; }
      const bx = w.querySelector("[data-er-bars]"); if (bx) bars(bx, w.querySelector("[data-er-peak]"), now);
    });
    last = v; updatedAt = now;
    widgets.forEach((w) => w.querySelectorAll("[data-er-updated]").forEach((u) => { u.textContent = w.dataset.erWait === "compact" ? "just now" : ago(); }));
  }
  render(true);
  setInterval(() => render(false), 60000);
  setInterval(() => widgets.forEach((w) => w.querySelectorAll("[data-er-updated]").forEach((u) => { const t = ago(); u.textContent = w.dataset.erWait === "compact" ? t.replace("updated ", "") : t; })), 30000);
})();

// Demo email: looks like a real address, but this is a fictional hospital, so a click explains instead of opening mail
(() => {
  let note = null, opener = null;
  const close = () => { if (note) { note.remove(); note = null; if (opener) opener.focus(); opener = null; } };
  document.addEventListener("click", (e) => {
    const link = e.target.closest("[data-demo-email]");
    if (!link) { if (note && !note.contains(e.target)) close(); return; }
    e.preventDefault();
    if (note) { close(); return; }
    opener = link;
    note = document.createElement("div");
    note.className = "demo-email-note"; note.setAttribute("role", "dialog"); note.setAttribute("aria-label", "About this email address"); note.tabIndex = -1;
    note.innerHTML = '<p><strong>This email isn’t real.</strong> Magnolia Regional is a fictional hospital made for a design project, so nothing sent here would arrive.</p><div class="demo-email-note__actions"><a href="index.html#contact">Use the request form</a><button type="button" data-close>Close</button></div>';
    document.body.appendChild(note);
    const r = link.getBoundingClientRect();
    note.style.left = Math.max(16, Math.min(r.left + window.scrollX, window.scrollX + document.documentElement.clientWidth - note.offsetWidth - 16)) + "px";
    note.style.top = (r.bottom + window.scrollY + 8) + "px";
    note.querySelector("[data-close]").addEventListener("click", close);
    note.focus();
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
})();

// Numbers count up once when they first come into view
(() => {
  const nums = document.querySelectorAll("[data-count]");
  if (!nums.length || window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
  nums.forEach((n) => { n.textContent = "0"; });
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return; io.unobserve(e.target);
    const el = e.target, to = +el.dataset.count, t0 = performance.now(), d = 1100;
    const step = (t) => { const k = Math.min(1, (t - t0) / d); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }), { threshold: 0.6 });
  nums.forEach((n) => io.observe(n));
})();

// Text size: three steps, remembered on this device
(() => {
  const SIZES = [["Default", "100%"], ["Larger", "112.5%"], ["Largest", "125%"]];
  let i = 0; try { i = Math.max(0, Math.min(2, +localStorage.getItem("magnolia-text") || 0)); } catch (e) {}
  const apply = () => { document.documentElement.style.fontSize = SIZES[i][1]; };
  apply();
  const wrap = document.createElement("div"); wrap.className = "mui-textsize";
  wrap.innerHTML = `<div class="mui-textsize__panel" id="mui-textsize-panel" role="group" aria-label="Text size" hidden><span class="mui-textsize__label">Text size</span>${SIZES.map((s, k) => `<button type="button" data-size="${k}" aria-pressed="${k === i}" aria-label="${s[0]} text" style="font-size:${0.85 + k * 0.15}rem">A</button>`).join("")}</div><button type="button" class="mui-textsize__btn focus-ring" aria-expanded="false" aria-controls="mui-textsize-panel" aria-label="Text size">Aa</button>`;
  document.body.appendChild(wrap);
  const btn = wrap.querySelector(".mui-textsize__btn"), panel = wrap.querySelector(".mui-textsize__panel");
  const toggle = (open) => { panel.hidden = !open; btn.setAttribute("aria-expanded", String(open)); };
  btn.addEventListener("click", () => toggle(panel.hidden));
  panel.addEventListener("click", (e) => {
    const b = e.target.closest("[data-size]"); if (!b) return;
    i = +b.dataset.size; apply(); try { localStorage.setItem("magnolia-text", String(i)); } catch (e) {}
    panel.querySelectorAll("[data-size]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !panel.hidden) { toggle(false); btn.focus(); } });
  document.addEventListener("click", (e) => { if (!wrap.contains(e.target) && !panel.hidden) toggle(false); });
})();

// Phones: bring the current page's link into view in the swipeable nav row
(() => {
  const cur = document.querySelector('.site-nav a[aria-current="page"]');
  if (!cur || window.innerWidth > 767) return;
  const ul = cur.closest("ul"); if (!ul) return;
  ul.scrollLeft = Math.max(0, cur.offsetLeft - ul.clientWidth / 2 + cur.offsetWidth / 2);
})();
