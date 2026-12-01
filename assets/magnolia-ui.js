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
  function spark(svg, now) {
    const start = new Date(now); start.setHours(6, 0, 0, 0);
    if (now < start) start.setDate(start.getDate() - 1);
    const pts = [];
    for (let t = start.getTime(); t <= now.getTime(); t += 30 * 60000) pts.push(estimate(new Date(t)));
    pts.push(estimate(now));
    const max = Math.max(...pts, 40), W = 320, H = 70, n = Math.max(1, pts.length - 1);
    const xy = pts.map((v, i) => [ (i / n) * W, H - 6 - (v / max) * (H - 14) ]);
    const line = xy.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
    const last = xy[xy.length - 1];
    svg.innerHTML = `<path d="${line} L ${W} ${H} L 0 ${H} Z" fill="#f4e2e1" opacity=".7"/><path d="${line}" fill="none" stroke="#9b2c3f" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/><circle cx="${last[0]}" cy="${last[1]}" r="4" fill="#9b2c3f"/>`;
    const path = svg.querySelector('path[stroke]');
    if (!reduce && path.getTotalLength) { const L = path.getTotalLength(); path.style.strokeDasharray = L; path.style.strokeDashoffset = L; path.getBoundingClientRect(); path.style.transition = "stroke-dashoffset 1.2s cubic-bezier(.23,1,.32,1)"; path.style.strokeDashoffset = 0; }
  }
  function render(first) {
    const now = new Date(), v = estimate(now);
    widgets.forEach((w) => {
      const num = w.querySelector("[data-er-min]"); if (num) countTo(num, v);
      const tr = w.querySelector("[data-er-trend]");
      if (tr && last !== null && last !== v) { const up = v > last; tr.dataset.dir = up ? "up" : "down"; tr.textContent = `${up ? "▲" : "▼"} ${Math.abs(v - last)} min`; }
      else if (tr && first) { tr.textContent = ""; }
      const s = w.querySelector("[data-er-spark]"); if (s && first) spark(s, now);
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

// The logo's magnolia blooms in the first time it scrolls into view
(() => {
  const hosts = [...document.querySelectorAll("main > .hero, .find-care")];
  if (!hosts.length) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  hosts.forEach((h) => {
    h.insertAdjacentHTML("afterbegin", `<img class="mui-bloom${reduce ? "" : " is-pending"}" src="assets/magnolia-bloom.webp" width="640" height="640" alt="" aria-hidden="true" decoding="async">`);
    h.classList.add("mui-drawn");
  });
  if (reduce || !("IntersectionObserver" in window)) { document.querySelectorAll(".mui-bloom").forEach((s) => s.classList.remove("is-pending")); return; }
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    const s = e.target.querySelector(":scope > .mui-bloom"); io.unobserve(e.target);
    s.getBoundingClientRect(); s.classList.add("is-blooming"); requestAnimationFrame(() => s.classList.remove("is-pending"));
  }), { threshold: 0.2 });
  hosts.forEach((h) => io.observe(h));
  setTimeout(() => document.querySelectorAll(".mui-bloom.is-pending").forEach((s) => s.classList.remove("is-pending")), 3000);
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
