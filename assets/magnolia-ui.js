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
