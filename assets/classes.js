// Magnolia Regional classes and community events: one schedule shared by the home page and classes.html.
// Dates are worked out from today, so the calendar never shows only past sessions.
// Sign-ups are a demo: they are saved in this browser only and nothing is sent anywhere.
(() => {
  const CATS = {
    healthy: { name: "Healthy living", icon: "leaf" },
    family: { name: "Family & parenting", icon: "baby" },
    heart: { name: "Heart health", icon: "heart-pulse" },
    support: { name: "Support groups", icon: "hand-heart" },
  };
  const CLASSES = [
    { id: "diabetes", short: "Diabetes", title: "Living well with diabetes", cat: "healthy", rule: { type: "weekly", dow: 3, every: 2, anchor: "2026-11-25" }, start: "18:00", end: "19:30", place: "Community Room B", lead: "Led by a registered nurse and dietitian", cap: 20, desc: "Practical tips on meals, medication and checking blood sugar." },
    { id: "new-parent", short: "Parents", title: "New parent support group", cat: "family", rule: { type: "weekly", dow: 4, every: 1 }, start: "10:00", end: "11:30", place: "Family Center, 2nd floor", lead: "Led by a lactation consultant", cap: 15, desc: "Feeding, sleep and recovery questions answered in a relaxed group. Babies welcome." },
    { id: "bp", short: "BP check", title: "Free blood pressure checks", cat: "heart", rule: { type: "weekly", dow: 6, every: 1 }, start: "09:00", end: "12:00", place: "Main lobby", lead: "Heart care nurses", dropIn: true, desc: "A quick reading and advice. No appointment needed." },
    { id: "childbirth", short: "Birth prep", title: "Childbirth preparation", cat: "family", rule: { type: "weekly", dow: 2, every: 1 }, start: "18:30", end: "20:30", place: "Family Center, Classroom 1", lead: "Led by labor and delivery nurses", cap: 12, desc: "What to expect in labor, comfort options and a tour of the birth center. Bring a support person." },
    { id: "cpr", short: "CPR", title: "CPR and first aid for families", cat: "heart", rule: { type: "weekly", dow: 6, every: 2, anchor: "2026-12-05" }, start: "13:00", end: "16:00", place: "Education Center, Room 3", lead: "Certified instructors", cap: 16, desc: "Hands-on CPR for adults, children and infants, plus choking and basic first aid." },
    { id: "yoga", short: "Yoga", title: "Gentle yoga for recovery", cat: "healthy", rule: { type: "weekly", dow: 1, every: 1 }, start: "17:30", end: "18:30", place: "Rehabilitation gym", lead: "Led by a physical therapist", cap: 18, desc: "Slow, seated and standing stretches for people healing from surgery or injury. Mats provided." },
    { id: "grief", short: "Grief", title: "Grief and loss support circle", cat: "support", rule: { type: "weekly", dow: 2, every: 2, anchor: "2026-12-01" }, start: "14:00", end: "15:30", place: "Chapel meeting room", lead: "Led by a hospital chaplain", cap: 12, desc: "A quiet space to share and listen, for anyone grieving a loved one." },
    { id: "quit", short: "Quit", title: "Quit smoking together", cat: "healthy", rule: { type: "weekly", dow: 3, every: 1 }, start: "12:00", end: "13:00", place: "Community Room A", lead: "Led by a respiratory therapist", cap: 20, desc: "Weekly support, a quit plan and free nicotine replacement samples." },
    { id: "caregiver", short: "Coffee", title: "Caregiver coffee hour", cat: "support", rule: { type: "monthly", dow: 5, nth: 1 }, start: "09:30", end: "10:30", place: "Garden Cafe", lead: "Hosted by our social work team", cap: 25, desc: "Meet other people caring for a family member. Coffee is on us." },
    { id: "memory", short: "Memory", title: "Healthy aging and memory talk", cat: "support", rule: { type: "monthly", dow: 4, nth: 3 }, start: "14:00", end: "15:00", place: "Community Room B", lead: "Led by a geriatric medicine doctor", cap: 40, desc: "Signs of memory change, staying sharp and when to see a doctor." },
  ];

  const pad = (n) => String(n).padStart(2, "0");
  const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseYmd = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const at = (day, hhmm) => { const [h, m] = hhmm.split(":").map(Number); const d = new Date(day); d.setHours(h, m, 0, 0); return d; };
  const DAY = 86400000;

  function occursOn(c, day) {
    const r = c.rule;
    if (day.getDay() !== r.dow) return false;
    if (r.type === "weekly") {
      if (r.every === 1) return true;
      const diff = Math.round((day - parseYmd(r.anchor)) / DAY / 7);
      return ((diff % r.every) + r.every) % r.every === 0;
    }
    if (r.type === "monthly") return Math.ceil(day.getDate() / 7) === r.nth;
    return false;
  }
  // Every session between two dates, earliest first
  function sessions(from, to, filter) {
    const out = []; const d = new Date(from); d.setHours(0, 0, 0, 0);
    for (; d <= to; d.setDate(d.getDate() + 1)) {
      CLASSES.forEach((c) => { if ((!filter || filter(c)) && occursOn(c, d)) out.push(session(c, new Date(d))); });
    }
    return out.sort((a, b) => a.start - b.start);
  }
  function session(c, day) { return { cls: c, key: `${c.id}@${ymd(day)}`, date: ymd(day), start: at(day, c.start), end: at(day, c.end) }; }
  function find(key) { const [id, date] = key.split("@"); const c = CLASSES.find((x) => x.id === id); return c && date ? session(c, parseYmd(date)) : null; }
  function nextOf(id, after = new Date()) {
    const c = CLASSES.find((x) => x.id === id); if (!c) return null;
    const d = new Date(after); d.setHours(0, 0, 0, 0);
    for (let i = 0; i < 70; i++, d.setDate(d.getDate() + 1)) { if (occursOn(c, d)) { const s = session(c, new Date(d)); if (s.end > after) return s; } }
    return null;
  }

  // Demo seats: a steady made-up number of seats already taken for each session, plus this browser's own sign-ups
  const KEY = "magnolia-signups";
  const mine = () => { try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { return {}; } };
  const saveMine = (m) => { try { localStorage.setItem(KEY, JSON.stringify(m)); } catch (e) {} };
  function seed(str) { let h = 2166136261; for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; }
  function taken(s) {
    if (s.cls.dropIn) return 0;
    const base = Math.floor(s.cls.cap * (0.35 + seed(s.key) * 0.55));
    const own = mine()[s.key]; return Math.min(s.cls.cap, base + (own ? own.party : 0));
  }
  const left = (s) => (s.cls.dropIn ? Infinity : s.cls.cap - taken(s));

  const fmtTime = (d) => d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  const fmtRange = (s) => `${fmtTime(s.start)} to ${fmtTime(s.end)}`;
  const fmtDay = (d, long) => d.toLocaleDateString("en-US", long ? { weekday: "long", month: "long", day: "numeric" } : { weekday: "short", month: "short", day: "numeric" });

  function ics(s) {
    const st = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
    const esc = (t) => t.replace(/[,;\\]/g, "\\$&");
    const body = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Magnolia Regional (fictional demo)//EN", "BEGIN:VEVENT",
      `UID:${s.key}@magnolia-demo`, `DTSTAMP:${st(new Date())}`, `DTSTART:${st(s.start)}`, `DTEND:${st(s.end)}`,
      `SUMMARY:${esc(s.cls.title)} (Magnolia Regional demo)`, `LOCATION:${esc(s.cls.place + ", Magnolia Regional Medical Center, 248 Magnolia Grove Way, Laurel Springs, GA")}`,
      `DESCRIPTION:${esc(s.cls.desc + " This is a fictional event from a student design project.")}`, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([body], { type: "text/calendar" }));
    a.download = s.cls.id + "-" + s.date + ".ics"; document.body.appendChild(a); a.click(); a.remove();
  }

  window.MagnoliaClasses = { CATS, CLASSES, sessions, session, find, nextOf, taken, left, mine, saveMine, ymd, parseYmd, fmtTime, fmtRange, fmtDay, ics };

  // Home page: the three event cards show their next real dates and link to that session's sign-up sheet
  document.addEventListener("DOMContentLoaded", () => {
    const cards = [...document.querySelectorAll("[data-class-card]")];
    cards.forEach((card) => {
      const s = nextOf(card.dataset.classCard, new Date(Date.now() + DAY)); if (!s) return;
      const t = card.querySelector("time"); if (t) { t.setAttribute("datetime", `${s.date}T${s.cls.start}`); const sp = t.querySelectorAll("span"); sp[0].textContent = s.start.toLocaleDateString("en-US", { month: "short" }); sp[1].textContent = s.start.getDate(); }
      const when = card.querySelector("[data-class-when]"); if (when) when.textContent = `${s.start.toLocaleDateString("en-US", { weekday: "long" })}, ${fmtRange(s)}`;
      const link = card.querySelector("[data-class-link]"); if (link) link.href = `classes.html?session=${encodeURIComponent(s.key)}`;
      const cal = card.querySelector("[data-class-cal]"); if (cal) cal.addEventListener("click", () => { ics(s); const l = cal.lastChild, was = l.textContent; l.textContent = "Added"; setTimeout(() => { l.textContent = was; }, 1800); });
      card.dataset.when = +s.start;
    });
    // Soonest first
    if (cards.length > 1) cards.sort((a, b) => a.dataset.when - b.dataset.when).forEach((c) => c.parentElement.appendChild(c));
  });
})();
