// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: red; icon-glyph: car;
// سيارتي — الوثائق والزيت والمخالفات. البيانات في iCloud (my-car.json) وتُعدّل من داخل التطبيق.
// صورة السيارة والشعار يختارهما المستخدم من شاشة البيانات (my-car-car.png و my-car-logo.png).
const RED = "#EB0A1E", INK = "#F5F4F0", MUT = 0.55, GRN = "#4ADE80", AMB = "#F5B84B", BAD = "#FF5A5F";
const VERSION = "1.1.0";
const REPO_RAW = "https://raw.githubusercontent.com/M0HM3D85/scriptable-widgets/main/my-car/";
const DAY = 864e5, FILE = "my-car.json", THREAD = "my-car", CAR_FILE = "my-car-car.png", LOGO_FILE = "my-car-logo.png";
const GM = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
const HM = ["محرم", "صفر", "ربيع الأول", "ربيع الآخر", "جمادى الأولى", "جمادى الآخرة", "رجب", "شعبان", "رمضان", "شوال", "ذو القعدة", "ذو الحجة"];
const DOW = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
const DEF = {
  v: 1,
  car: { name: "MY CAR", sub: "", plateAr: "", plateNum: "", plateEn: "", plateStyle: "long", band: "#E0313B", paint: "#A9BDD0", odoStyle: "mech" },
  docs: {
    istimara: { end: null, years: 1 },
    insurance: { end: null, years: 1, company: "", cover: "طرف ثالث" },
    inspection: { last: null, months: 12 },
    license: { end: null, years: 10 },
  },
  fines: { count: 0, amount: 0 },
  odo: [], // [{d:"yyyy-mm-dd", km}]
  oil: { lastKm: null, lastDate: null, interval: 10000, notified: [] },
  log: [], // [{d, km, t:"oil"|"other", place, cost}]
  ui: { tab: "docs", hide: false },
  undo: null,
};

// ---------------- التواريخ والأرقام ----------------
const pad = (n) => String(n).padStart(2, "0");
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = (s) => (s ? new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) : null);
const day0 = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const diff = (a, b) => Math.round((day0(b) - day0(a)) / DAY);
const addYears = (d, n) => new Date(d.getFullYear() + n, d.getMonth(), d.getDate());
const addMonths = (d, n) => new Date(d.getFullYear(), d.getMonth() + n, d.getDate());
const num = (n) => Math.round(n).toLocaleString("en-US");
const arDigits = (s) => String(s).replace(/\d/g, (c) => "٠١٢٣٤٥٦٧٨٩"[c]);
const gText = (d) => `${d.getDate()} ${GM[d.getMonth()]} ${d.getFullYear()}`;
const gShort = (d) => `${DOW[d.getDay()]} ${d.getDate()} ${GM[d.getMonth()]}`;
function hText(d) {
  try {
    const o = {}; for (const p of new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { day: "numeric", month: "numeric", year: "numeric" }).formatToParts(d)) o[p.type] = p.value;
    return `${+o.day} ${HM[+o.month - 1]} ${parseInt(o.year)}`;
  } catch (e) { return ""; }
}
const dayUnit = (n) => (n === 1 ? "يوم" : n === 2 ? "يومان" : n >= 3 && n <= 10 ? "أيام" : "يومًا");
const inDays = (n) => (n === 0 ? "اليوم" : n === 1 ? "غدًا" : n === 2 ? "بعد يومين" : `بعد ${n} ${dayUnit(n)}`);
const agoText = (n) => (n <= 0 ? "اليوم" : n === 1 ? "أمس" : n === 2 ? "قبل يومين" : `قبل ${n} ${dayUnit(n)}`);

// حروف اللوحات السعودية (17 حرفًا) ومقابلها الإنجليزي؛ الإنجليزي يُكتب بعكس ترتيب العربي
const PL = { "ا": "A", "أ": "A", "ب": "B", "ح": "J", "د": "D", "ر": "R", "س": "S", "ص": "X", "ط": "T", "ع": "E", "ق": "G", "ك": "K", "ل": "L", "م": "Z", "ن": "N", "ه": "H", "ة": "H", "و": "U", "ى": "V", "ي": "V" };
const plateEnFrom = (ar) => [...String(ar || "").replace(/[\sـ]/g, "")].map((c) => PL[c] || "").reverse().join("");

// ---------------- التخزين (iCloud) ----------------
const FM = (() => { try { return FileManager.iCloud(); } catch (e) { return FileManager.local(); } })();
const PATH = FM.joinPath(FM.documentsDirectory(), FILE);
async function load() {
  const base = JSON.parse(JSON.stringify(DEF));
  try {
    if (FM.fileExists(PATH)) {
      try { await FM.downloadFileFromiCloud(PATH); } catch (e) {}
      const s = JSON.parse(FM.readString(PATH));
      for (const k of Object.keys(base)) if (s[k] !== undefined) base[k] = typeof base[k] === "object" && base[k] && !Array.isArray(base[k]) && s[k] && typeof s[k] === "object" && !Array.isArray(s[k]) ? merge(base[k], s[k]) : s[k];
    }
  } catch (e) {}
  return base;
}
function merge(a, b) { const o = { ...a }; for (const k of Object.keys(b)) o[k] = a[k] && typeof a[k] === "object" && !Array.isArray(a[k]) && b[k] && typeof b[k] === "object" ? merge(a[k], b[k]) : b[k]; return o; }
function save(s) { FM.writeString(PATH, JSON.stringify(s)); }

// ---------------- التحديثات (من GitHub مرة في اليوم) ----------------
function newer(a, b) { const x = String(a || "").split(".").map(Number), y = String(b || "").split(".").map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; }
const hasUpdate = (s) => !!(s.upd && newer(s.upd.latest, VERSION));
async function checkUpdate(s, force) {
  if (!force && s.upd && Date.now() - (s.upd.at || 0) < DAY) return false;
  try {
    const r = new Request(REPO_RAW + "version.json"); r.timeoutInterval = 6;
    const j = await r.loadJSON();
    s.upd = { at: Date.now(), latest: String(j.version || ""), notes: String(j.notes || "").slice(0, 300) };
  } catch (e) { s.upd = { ...(s.upd || {}), at: Date.now() }; }
  return true;
}
async function installUpdate(s) {
  const r = new Request(REPO_RAW + encodeURIComponent("سيارتي") + ".js"); r.timeoutInterval = 20;
  const code = await r.loadString();
  const m = code.match(/const VERSION = "([\d.]+)"/);
  if (!m || code.length < 20000 || !code.includes("Script.setWidget")) throw new Error("الملف الذي وصل غير صالح");
  const fm = FileManager.iCloud(), path = fm.joinPath(fm.documentsDirectory(), Script.name() + ".js");
  fm.writeString(path, code);
  s.upd = { at: Date.now(), latest: m[1], notes: "" }; save(s);
  return m[1];
}

// ---------------- النموذج ----------------
const col = (d) => (d < 0 ? BAD : d <= 14 ? BAD : d <= 60 ? AMB : GRN);
function docs(s, today) {
  const D = s.docs, out = [];
  const ist = parse(D.istimara.end), ins = parse(D.insurance.end), il = parse(D.inspection.last), insp = il ? addMonths(il, D.inspection.months || 12) : null, lic = parse(D.license.end);
  const frac = (start, end) => Math.max(0, Math.min(1, (today - start) / (end - start || 1)));
  let ready = "";
  if (ist && ins && ins < ist) ready = "⚠ التأمين ينتهي قبلها";
  else if (ist && insp && insp < ist) ready = "⚠ الفحص ينتهي قبلها";
  else if (ist && ins && insp) ready = "✓ جاهزة للتجديد";
  const add = (key, name, end, sub, start, extra = {}) => out.push(end ? { key, name, end, sub, frac: frac(start, end), ...extra } : { key, name, end: null, sub: "", frac: 0, missing: true });
  add("istimara", "الاستمارة", ist, ist && hText(ist), ist && addYears(ist, -(D.istimara.years || 1)), ready ? { ready } : {});
  add("insurance", "التأمين", ins, [D.insurance.company, D.insurance.cover].filter(Boolean).join(" · "), ins && addYears(ins, -(D.insurance.years || 1)));
  add("inspection", "الفحص الدوري", insp, il && `آخر فحص ${gText(il)}`, il);
  add("license", "رخصة القيادة", lic, lic && (D.license.h && D.license.hFor === D.license.end ? D.license.h : hText(lic)), lic && addYears(lic, -(D.license.years || 10)));
  for (const d of out) d.days = d.missing ? null : diff(today, d.end);
  return out;
}
// الوثائق التي لها تاريخ، الأقرب أولًا
const known = (D) => D.filter((d) => !d.missing).sort((a, b) => a.days - b.days);
function oilModel(s, today) {
  const R = [...s.odo].filter((r) => r && r.d && isFinite(r.km)).sort((a, b) => a.d.localeCompare(b.d) || a.km - b.km);
  const m = { readings: R, cur: R[R.length - 1] || null, interval: +s.oil.interval || 10000 };
  if (m.cur) {
    m.ago = diff(parse(m.cur.d), today);
    m.nextRemind = Math.max(0, 14 - m.ago);
    const cd = parse(m.cur.d), win = R.filter((r) => diff(parse(r.d), cd) <= 120);
    const r0 = win[0];
    const span = r0 ? diff(parse(r0.d), cd) : 0;
    if (r0 && span >= 5 && m.cur.km > r0.km) m.avg = (m.cur.km - r0.km) / span;
    const ms = new Date(today.getFullYear(), today.getMonth(), 1);
    const before = R.filter((r) => parse(r.d) < ms).pop(), inMonth = R.filter((r) => parse(r.d) >= ms);
    const base = before || inMonth[0];
    if (base && base !== m.cur) m.month = m.cur.km - base.km;
  }
  if (m.cur && s.oil.lastKm != null) {
    m.since = m.cur.km - s.oil.lastKm;
    m.remain = m.interval - m.since;
    m.next = s.oil.lastKm + m.interval;
    if (m.avg && m.remain > 0) m.pred = new Date(parse(m.cur.d).getTime() + Math.ceil(m.remain / m.avg) * DAY);
  }
  m.color = m.remain == null ? INK : m.remain <= 0 ? BAD : m.remain <= 1000 ? AMB : GRN;
  return m;
}

// ---------------- أزرار الويدجت ----------------
function doRenew(s, key, today) {
  const d = s.docs[key];
  if (key === "inspection") { d.last = iso(today); return; }
  const end = parse(d.end), base = end >= today ? end : today;
  d.end = iso(addYears(base, d.years || 1));
}
function handle(s, id, today) {
  if (!id) return false;
  const now = Date.now();
  if (id === "eye") s.ui.hide = !s.ui.hide;
  else if (id === "tab-docs") s.ui.tab = "docs";
  else if (id === "tab-maint") s.ui.tab = "maint";
  else if (id === "odostyle") s.car.odoStyle = s.car.odoStyle === "digital" ? "mech" : "digital";
  else if (id.startsWith("renew-")) {
    const key = id.slice(6);
    s.undo = { kind: "doc", key, prev: JSON.stringify(s.docs[key]), at: now };
    doRenew(s, key, today);
  } else if (id === "fine+") s.fines.count = (s.fines.count || 0) + 1;
  else if (id === "fine-") { s.fines.count = Math.max(0, (s.fines.count || 0) - 1); if (!s.fines.count) s.fines.amount = 0; }
  else if (id === "oil") {
    const cur = oilModel(s, today).cur;
    if (!cur) return false;
    s.undo = { kind: "oil", prev: JSON.stringify(s.oil), logLen: s.log.length, at: now };
    s.oil.lastKm = cur.km; s.oil.lastDate = iso(today); s.oil.notified = [];
    s.log.push({ d: iso(today), km: cur.km, t: "oil", place: "", cost: "" });
  } else if (id === "undo" && s.undo) {
    const u = s.undo;
    if (u.kind === "doc") s.docs[u.key] = JSON.parse(u.prev);
    if (u.kind === "oil") { s.oil = JSON.parse(u.prev); s.log = s.log.slice(0, u.logLen); }
    s.undo = null;
  } else return false;
  return true;
}
const undoFor = (s, kind, key) => s.undo && s.undo.kind === kind && (kind !== "doc" || s.undo.key === key) && Date.now() - s.undo.at < 120000;

// ---------------- الرسم ----------------
function wsize() {
  const sc = Device.screenSize(), sw = Math.round(Math.min(sc.width, sc.height)), sh = Math.max(sc.width, sc.height);
  const T = { 440: 372, 430: 364, 428: 364, 414: 360, 402: 348, 393: 338, 390: 338, 375: sh < 700 ? 321 : 329, 320: 292 };
  return T[sw] || Math.round(sw * 0.866);
}
const cl = (h, a = 1) => new Color(h, a);
let IMG = {};
function img(name) {
  if (!(name in IMG)) {
    IMG[name] = null;
    try { const p = FM.joinPath(FM.documentsDirectory(), name === "car" ? CAR_FILE : LOGO_FILE); if (FM.fileExists(p)) IMG[name] = FM.readImage(p); } catch (e) {}
  }
  return IMG[name];
}
async function preload() {
  for (const f of [CAR_FILE, LOGO_FILE]) { try { const p = FM.joinPath(FM.documentsDirectory(), f); if (FM.fileExists(p)) await FM.downloadFileFromiCloud(p); } catch (e) {} }
}
const estW = (t, size, bold) => [...String(t)].reduce((a, ch) => a + size * (/[0-9٠-٩]/.test(ch) ? 0.6 : ch === " " ? 0.28 : /[A-Z]/.test(ch) ? 0.68 : bold ? 0.52 : 0.47), 0);
function canvas(bw, bh) {
  const k = wsize() / 338, c = new DrawContext();
  c.size = new Size(Math.round(bw * k), Math.round(bh * k)); c.opaque = false; c.respectScreenScale = true;
  const R = (x, y, w, h) => new Rect(x * k, y * k, w * k, h * k);
  const g = {
    c, k, bw, bh, hits: [],
    bg() { const N = 40; for (let i = 0; i < N; i++) { const f = i / (N - 1); c.setFillColor(cl(mix("#22252b", "#0e0e10", f))); c.fillRect(R(0, (bh * i) / N, bw, bh / N + 1)); } },
    rr(x, y, w, h, r, fill, fa = 1) { const p = new Path(); p.addRoundedRect(R(x, y, w, h), r * k, r * k); c.addPath(p); c.setFillColor(cl(fill, fa)); c.fillPath(); },
    stroke(x, y, w, h, r, color, a = 1, lw = 1) { const p = new Path(); p.addRoundedRect(R(x, y, w, h), r * k, r * k); c.addPath(p); c.setStrokeColor(cl(color, a)); c.setLineWidth(lw * k); c.strokePath(); },
    ell(x, y, w, h, fill, a = 1) { c.setFillColor(cl(fill, a)); c.fillEllipse(R(x, y, w, h)); },
    line(pts, color, a = 1, lw = 1) { const p = new Path(); p.addLines(pts.map(([x, y]) => new Point(x * k, y * k))); c.addPath(p); c.setStrokeColor(cl(color, a)); c.setLineWidth(lw * k); c.strokePath(); },
    t(text, x, y, w, size, { bold = false, color = INK, a = 1, align = "right", h, mono = false, light = false } = {}) {
      let F = null;
      try { if (mono) F = Font.boldMonospacedSystemFont(size * k); else if (light) F = Font.lightSystemFont(size * k); } catch (e) {}
      c.setFont(F || (bold ? Font.boldSystemFont(size * k) : Font.systemFont(size * k))); c.setTextColor(cl(color, a));
      if (align === "right") c.setTextAlignedRight(); else if (align === "center") c.setTextAlignedCenter(); else c.setTextAlignedLeft();
      c.drawTextInRect(String(text), R(x, y, w, h || size * 1.4));
    },
    image(im, x, y, w, h) { if (im) c.drawImageInRect(im, R(x, y, w, h)); },
    hit(x, y, w, h, id) { this.hits.push({ x, y, w, h, id }); },
  };
  return g;
}
function mix(a, b, f) { const p = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16); return "#" + [0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * f).toString(16).padStart(2, "0")).join(""); }

function eye(g, x, y, hidden, bh) { // زر إظهار/إخفاء اللوحة
  g.ell(x, y, 22, 22, "#FFFFFF", 0.2);
  g.stroke(x + 5, y + 7.5, 12, 7, 3.5, "#FFFFFF", 1, 1.4);
  g.ell(x + 9, y + 9, 4, 4, "#FFFFFF");
  if (hidden) g.line([[x + 5, y + 5], [x + 17, y + 17]], "#FFFFFF", 1, 1.6);
  g.hit(x - 4, 0, 30, bh, "eye");
}
function band(g, s, { h = 30, title = "سيارتي", fs = 12, info = "", tabs = false } = {}) {
  const BAND = s.car.band || RED; g.bandColor = BAND;
  g.rr(0, 0, g.bw, h, 0, BAND);
  const lh = h - 13, lw = lh * 1.55;
  const L = img("logo");
  if (L) { const ar = L.size.width / L.size.height, ww = Math.min(lh * ar, lh * 2.2); g.image(L, g.bw - 14 - ww, (h - lh) / 2, ww, lh); }
  else carGlyph(g, g.bw - 14 - lw, (h - lh) / 2, lw, lh);
  g.t(title, g.bw - 14 - lw - 6 - 80, (h - fs * 1.35) / 2, 80, fs, { bold: true, color: "#FFFFFF" });
  eye(g, 12, (h - 22) / 2, s.ui.hide, h);
  if (hasUpdate(s) && g.bw > 200) {
    const tw = estW(title, fs, true), bx = g.bw - 14 - lw - 6 - tw - 8 - 50;
    g.rr(bx, (h - 17) / 2, 50, 17, 8, "#FFFFFF", 1);
    g.t("تحديث ⬇", bx, (h - 17) / 2 + 3, 50, 9.5, { bold: true, color: BAND, align: "center" });
    g.hit(bx, 0, 50, h, "edit-update");
  }
  if (tabs) {
    const pill = (x, label, on, id) => {
      g.rr(x, (h - 20) / 2, 52, 20, 7, on ? "#FFFFFF" : "#FFFFFF", on ? 1 : 0.18);
      g.t(label, x, (h - 20) / 2 + 3.5, 52, 10.5, { bold: true, color: on ? BAND : "#FFFFFF", align: "center" });
      g.hit(x, 0, 52, h, id);
    };
    pill(40, "الصيانة", s.ui.tab === "maint", "tab-maint");
    pill(96, "الوثائق", s.ui.tab !== "maint", "tab-docs");
  } else if (info) g.t(info, 40, (h - 10 * 1.35) / 2 + 0.5, 150, 10, { bold: true, color: "#FFFFFF", a: 0.92, align: "left" });
}
function plateLong(g, s, x, y, w) {
  const h = w * 0.235, P = { ...s.car, plateEn: s.car.plateEn || plateEnFrom(s.car.plateAr) }, hid = s.ui.hide, k = w / 124;
  g.rr(x, y, w, h, 3.5 * k, "#FFFFFF");
  g.stroke(x, y, w, h, 3.5 * k, "#111111", 1, 1.4 * k);
  const nw = w * 0.42, mw = w * 0.16, lx = x + nw + mw;
  g.line([[x + nw, y], [x + nw, y + h]], "#111111", 1, 1.1 * k);
  g.line([[lx, y], [lx, y + h]], "#111111", 1, 1.1 * k);
  g.line([[x, y + h / 2], [x + nw, y + h / 2]], "#111111", 1, 1.1 * k);
  g.line([[lx, y + h / 2], [x + w, y + h / 2]], "#111111", 1, 1.1 * k);
  g.t("السعودية", x + nw, y + 2.5 * k, mw, 4.6 * k, { bold: true, color: "#111111", align: "center" });
  g.t("KSA", x + nw, y + h * 0.42, mw, 6.2 * k, { bold: true, color: "#111111", align: "center" });
  g.ell(x + nw + mw / 2 + 3 * k, y + h - 7.5 * k, 4.6 * k, 4.6 * k, "#111111");
  const cell = (t, cx, cw, cy, f) => g.t(t, cx, cy + (h / 2 - f * 1.3) / 2, cw, f, { bold: true, color: "#111111", align: "center" });
  const sp = (t) => String(t).split("").join(" ");
  cell(hid ? "• • • •" : arDigits(P.plateNum), x, nw, y, 12 * k);
  cell(hid ? "• • •" : P.plateAr, lx, w - nw - mw, y, 11 * k);
  cell(hid ? "• • • •" : P.plateNum, x, nw, y + h / 2, 11.5 * k);
  cell(hid ? "• • •" : sp(P.plateEn), lx, w - nw - mw, y + h / 2, 10.5 * k);
  return h;
}
function plate(g, s, x, y, sc = 1) {
  const w = 118 * sc, h = 44 * sc, P = { ...s.car, plateEn: s.car.plateEn || plateEnFrom(s.car.plateAr) }, hid = s.ui.hide;
  g.rr(x, y, w, h, 5 * sc, "#FFFFFF");
  g.stroke(x, y, w, h, 5 * sc, "#111111", 1, 1.6 * sc);
  const sw = 13 * sc, cw = (w - sw) / 2;
  g.rr(x + w - sw, y + 1, sw - 1, h - 2, 3 * sc, "#E9EDF0");
  g.line([[x + w - sw, y], [x + w - sw, y + h]], "#111111", 1, 1.2 * sc);
  g.line([[x + cw, y], [x + cw, y + h]], "#111111", 1, 1.2 * sc);
  g.line([[x, y + h / 2], [x + w - sw, y + h / 2]], "#111111", 1, 1.2 * sc);
  g.t("KSA", x + w - sw, y + h - 10 * sc, sw, 5.5 * sc, { bold: true, color: "#111111", align: "center" });
  const cell = (t, cx, cy, f) => g.t(t, cx, cy + (h / 2 - f * 1.3) / 2, cw, f, { bold: true, color: "#111111", align: "center" });
  cell(hid ? "• • • •" : arDigits(P.plateNum), x, y, 13 * sc);
  cell(hid ? "• • •" : P.plateAr, x + cw, y, 13 * sc);
  cell(hid ? "• • • •" : P.plateNum, x, y + h / 2, 12 * sc);
  cell(hid ? "• • •" : P.plateEn.split("").join(" "), x + cw, y + h / 2, 12 * sc);
}
function carGlyph(g, x, y, w, h) { // أيقونة سيارة بيضاء بسيطة
  const cx = x + w / 2, s = h / 14;
  g.rr(cx - 9 * s, y + 5 * s, 18 * s, 6 * s, 2.5 * s, "#FFFFFF");
  g.rr(cx - 5.5 * s, y + 1.5 * s, 11 * s, 5 * s, 2 * s, "#FFFFFF");
  g.ell(cx - 7 * s, y + 9 * s, 4.5 * s, 4.5 * s, g.bandColor || RED); g.ell(cx + 2.5 * s, y + 9 * s, 4.5 * s, 4.5 * s, g.bandColor || RED);
  g.ell(cx - 6.3 * s, y + 9.7 * s, 3.1 * s, 3.1 * s, "#FFFFFF"); g.ell(cx + 3.2 * s, y + 9.7 * s, 3.1 * s, 3.1 * s, "#FFFFFF");
}
function genericCar(g, x, y, w, paint) { // رسم عام لسيارة SUV (من رسمي)، بلون يختاره المستخدم
  const k = w / 210, c = g.c, P = (px, py) => new Point((x + px * k) * g.k, (y + py * k) * g.k);
  const shape = (cmds, fill, a = 1) => {
    const p = new Path(); let cur = null;
    for (const q of cmds) { if (q[0] === "M") p.move(P(q[1], q[2])); else if (q[0] === "L") p.addLine(P(q[1], q[2])); else if (q[0] === "Q") p.addQuadCurve(P(q[3], q[4]), P(q[1], q[2])); else if (q[0] === "Z") p.closeSubpath(); }
    c.addPath(p); c.setFillColor(cl(fill, a)); c.fillPath();
  };
  g.ell(x + 2 * k, y + 74 * k, 206 * k, 9 * k, "#000000", 0.45);
  g.rr(x + 96 * k, y + 8 * k, 78 * k, 2.2 * k, 1.1 * k, "#3b444d");
  const body = [["M", 6, 64], ["Q", 3, 58, 4, 52], ["Q", 5, 46.5, 12, 44.5], ["L", 58, 38.5], ["Q", 70, 26, 86, 15], ["Q", 91, 11.5, 99, 11], ["L", 170, 10.6], ["Q", 181, 10.8, 189, 15], ["L", 198, 21], ["Q", 201.5, 24, 202.3, 32], ["L", 205, 48], ["Q", 206.2, 58, 204, 64], ["Z"]];
  shape(body, paint);
  shape([["M", 12, 44.5], ["L", 58, 38.5], ["Q", 70, 26, 86, 15], ["Q", 91, 11.5, 99, 11], ["L", 170, 10.6], ["Q", 181, 10.8, 189, 15], ["L", 198, 21], ["Q", 201.5, 24, 202.3, 32], ["L", 203, 36], ["L", 12, 46], ["Z"]], "#FFFFFF", 0.18);
  shape([["M", 5, 57], ["L", 205, 57], ["Q", 206, 61, 204, 64], ["L", 6, 64], ["Q", 4.5, 61, 5, 57], ["Z"]], "#2c3138");
  for (const ax of [42, 157]) g.ell(x + (ax - 21) * k, y + 45 * k, 42 * k, 42 * k, "#1a1f24");
  shape([["M", 66, 37.6], ["Q", 77, 26, 91, 15.6], ["L", 117, 14.8], ["L", 117, 37.2], ["Z"]], "#1d2733");
  shape([["M", 121, 14.8], ["L", 150, 14.8], ["L", 150, 36.6], ["L", 121, 37], ["Z"]], "#1d2733");
  shape([["M", 154, 14.8], ["L", 171, 14.8], ["Q", 181, 15.4, 187.5, 20.4], ["L", 190.6, 30.5], ["Q", 172, 33.5, 154, 36.4], ["Z"]], "#1d2733");
  shape([["M", 70, 35], ["L", 95, 15.8], ["L", 101, 15.6], ["L", 77, 35.4], ["Z"]], "#FFFFFF", 0.13);
  g.rr(x + 104 * k, y + 41.2 * k, 7 * k, 1.8 * k, 0.9 * k, "#FFFFFF", 0.8); g.rr(x + 137 * k, y + 40.6 * k, 7 * k, 1.8 * k, 0.9 * k, "#FFFFFF", 0.8);
  shape([["M", 5.5, 47], ["Q", 9, 44.2, 24, 43], ["L", 23, 45.4], ["Q", 12, 46.6, 6, 49.2], ["Z"]], "#F4FBFF");
  shape([["M", 199, 26], ["L", 203.4, 34], ["L", 204.2, 44], ["L", 200.6, 43.4], ["Q", 200.4, 33, 197.6, 27], ["Z"]], "#E8202F");
  for (const ax of [42, 157]) {
    g.ell(x + (ax - 15.8) * k, y + (64.5 - 15.8) * k, 31.6 * k, 31.6 * k, "#0c0f12");
    g.ell(x + (ax - 10.2) * k, y + (64.5 - 10.2) * k, 20.4 * k, 20.4 * k, "#b9c2ca");
    g.ell(x + (ax - 7.4) * k, y + (64.5 - 7.4) * k, 14.8 * k, 14.8 * k, "#4b555f");
    g.ell(x + (ax - 2.6) * k, y + (64.5 - 2.6) * k, 5.2 * k, 5.2 * k, "#d9e0e6");
  }
}
function carImg(g, x, y, w, s) {
  const im = img("car");
  if (im) { const ar = im.size.width / im.size.height, h = w / 2.594, ww = Math.min(w, h * ar); g.image(im, x + (w - ww) / 2, y + (h - ww / ar) / 2, ww, ww / ar); }
  else genericCar(g, x, y + 2, w, (s && s.car.paint) || "#A9BDD0");
}
function btn(g, label, x, y, w, id, { h = 22, color = INK, bg = "#FFFFFF", ba = 0.1 } = {}) {
  g.rr(x, y, w, h, 9, bg, ba);
  g.t(label, x, y + (h - 10.5 * 1.3) / 2, w, 10.5, { bold: true, color, align: "center" });
  if (id) g.hit(x - 3, y - 4, w + 6, h + 8, id);
}
function roundBtn(g, label, x, y, d, id) {
  g.ell(x, y, d, d, "#FFFFFF", 0.12);
  g.t(label, x, y + (d - d * 0.62 * 1.3) / 2, d, d * 0.62, { bold: true, align: "center" });
  g.hit(x - 4, y - 4, d + 8, d + 8, id);
}

function docRow(g, s, d, y) {
  if (d.missing) {
    g.t(d.name, 150, y, 174, 12.5, { bold: true });
    g.t("لم يُدخل التاريخ بعد", 120, y + 17, 204, 9.5, { a: MUT });
    g.rr(120, y + 32, 204, 4, 2, "#FFFFFF", 0.1);
    g.t("—", 66, y + 1, 50, 17, { bold: true, a: MUT, align: "center" });
    btn(g, "إدخال ✎", 12, y + 7, 52, "edit-docs");
    return;
  }
  const c = col(d.days);
  g.t(d.name, 150, y, 174, 12.5, { bold: true });
  const nw = estW(d.name, 12.5, true);
  g.t(gText(d.end), 120, y + 2, 204 - nw - 6, 10, { a: MUT });
  if (d.ready) {
    const rw = estW(d.ready, 9.5, true);
    g.t(d.ready, 120, y + 17, 204 - estW(d.sub + " · ", 9.5) , 9.5, { bold: true, color: d.ready[0] === "✓" ? GRN : AMB });
    g.t(d.sub + " ·", 120 + 204 - estW(d.sub + " ·", 9.5) - 2, y + 17, estW(d.sub + " ·", 9.5) + 2, 9.5, { a: MUT });
  } else g.t(d.sub, 120, y + 17, 204, 9.5, { a: MUT });
  g.rr(120, y + 32, 204, 4, 2, "#FFFFFF", 0.1);
  const fw = Math.max(4, 204 * d.frac); g.rr(324 - fw, y + 32, fw, 4, 2, c);
  if (d.days >= 0) { g.t(num(d.days), 66, y + 1, 50, 17, { bold: true, color: c, align: "center" }); g.t("يوم", 66, y + 21, 50, 9, { a: MUT, align: "center" }); }
  else { g.t("منتهٍ", 66, y + 3, 50, 13, { bold: true, color: BAD, align: "center" }); g.t(`منذ ${-d.days}`, 66, y + 21, 50, 9, { a: MUT, align: "center" }); }
  if (undoFor(s, "doc", d.key)) btn(g, "تراجع ↶", 12, y + 7, 52, "undo", { color: AMB });
  else if (d.days <= 60) btn(g, "جدّدت ↻", 12, y + 7, 52, "renew-" + d.key);
  else g.t("ساري", 12, y + 12, 52, 10, { a: MUT, align: "center" });
}
function finesRow(g, s, y) {
  const n = s.fines.count || 0, c = n ? BAD : GRN;
  g.t("المخالفات", 150, y + 8, 174, 11, { a: MUT });
  roundBtn(g, "+", 14, y + 3, 24, "fine+");
  g.t(String(n), 42, y - 1, 64, 18, { bold: true, color: c, align: "center" });
  const sub = n ? (s.fines.amount ? `${num(s.fines.amount)} ر.س` : "غير مسددة") : "لا مخالفات";
  g.t(sub, 38, y + 18, 72, 9, { a: MUT, align: "center" });
  roundBtn(g, "−", 110, y + 3, 24, "fine-");
}
const SEP = (g, y) => g.rr(14, y, 310, 1, 0, "#FFFFFF", 0.07);

function docsPage(g, s, D, y0 = 30) {
  if (s.car.plateStyle === "long") plateLong(g, s, 198, y0 + 13, 126); else plate(g, s, 216, y0 + 7, 0.92);
  g.t(s.car.name, 200, y0 + 50, 140 , 11.5, { bold: true, align: "center" });
  g.t(s.car.sub, 200, y0 + 64, 140, 9, { a: MUT, align: "center" });
  carImg(g, 10, y0 + 10, 136, s);
  let y = y0 + 84;
  D.forEach((d, i) => { if (i) SEP(g, y - 6); docRow(g, s, d, y); y += 46; });
  SEP(g, y - 6);
  finesRow(g, s, y);
}
function ring(g, cx, cy, r, frac, color) {
  const pts = (a0, a1) => { const out = []; for (let i = 0; i <= 60; i++) { const a = a0 + (a1 - a0) * (i / 60); out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return out; };
  g.line(pts(0, Math.PI * 2), "#FFFFFF", 0.1, 9);
  const f = Math.max(0.01, Math.min(1, frac));
  g.line(pts(-Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * f), color, 1, 9);
}
function oilBlock(g, s, M, y, compact) {
  const editURL = "edit-odo";
  if (!M.cur || s.oil.lastKm == null) {
    g.t("تغيير الزيت", 14, y + 4, 310, 14, { bold: true });
    g.t(!M.cur ? "أدخل قراءة العداد الحالية لبدء الحساب" : "أدخل قراءة العداد عند آخر تغيير زيت", 14, y + 26, 310, 11, { a: MUT });
    btn(g, "إدخال البيانات ✎", 224, y + 48, 100, editURL);
    return;
  }
  const r = compact ? 32 : 40, cx = 324 - r - 4, cy = y + r + 6;
  ring(g, cx, cy, r, M.since / M.interval, M.color);
  const big = M.remain >= 0 ? num(M.remain) : num(-M.remain);
  g.t(big, cx - r, cy - (compact ? 13 : 15), 2 * r, compact ? 15 : 19, { bold: true, color: M.color, align: "center" });
  g.t(M.remain >= 0 ? "كم باقية" : "كم متأخر", cx - r, cy + (compact ? 4 : 6), 2 * r, 9.5, { a: MUT, align: "center" });
  const tx = 14, tw = cx - r - 14 - 10;
  g.t("تغيير الزيت", tx, y + 6, tw, 14, { bold: true });
  g.t(`مشيت ${num(M.since)} من ${num(M.interval)} كم`, tx, y + 26, tw, 11);
  const pred = M.remain <= 0 ? "حان موعد التغيير" : M.pred ? `تقريبًا ${gShort(M.pred)}` : "يظهر التاريخ المتوقع بعد قراءتين";
  g.t(pred, tx, y + 44, tw, 11, { bold: true, color: M.remain <= 0 ? BAD : AMB });
  if (!compact) g.t(M.avg ? `متوسط مشيك ${num(M.avg)} كم يوميًا` : "", tx, y + 62, tw, 10, { a: MUT });
}
// عداد ميكانيكي (عجلات) أو رقمي (شاشة) — يُرسم من اليمين عند right
function odoDisplay(g, s, km, right, y, sc = 1) {
  const style = s.car.odoStyle === "digital" ? "digital" : "mech";
  let w;
  if (style === "mech") {
    const d = String(km == null ? 0 : Math.max(0, Math.round(km))).padStart(6, "0").split("");
    const dw = 19 * sc, dh = 30 * sc, gap = 2 * sc, pad = 5 * sc, unit = 16 * sc;
    w = pad * 2 + d.length * dw + (d.length - 1) * gap + unit; const h = dh + pad * 2, x = right - w;
    g.rr(x - 1.5 * sc, y - 1.5 * sc, w + 3 * sc, h + 3 * sc, 7 * sc, "#6B6457");
    g.rr(x, y, w, h, 6 * sc, "#161616");
    d.forEach((ch, i) => {
      const last = i === d.length - 1, dx = x + pad + i * (dw + gap), dy = y + pad;
      const N = 8; for (let j = 0; j < N; j++) { const f = Math.abs(j - (N - 1) / 2) / ((N - 1) / 2); g.rr(dx, dy + (dh * j) / N, dw, dh / N + 0.6, 0, last ? mix("#FFFDF6", "#A39B8A", f * f) : mix("#3A3A3A", "#050505", f * f)); }
      const fg = last ? "#111111" : "#F2EFE6";
      g.t(String((+ch + 9) % 10), dx, dy - 1.5 * sc, dw, 7 * sc, { mono: true, color: fg, a: 0.25, align: "center" });
      g.t(ch, dx, dy + (dh - 17 * sc * 1.2) / 2, dw, 17 * sc, { mono: true, color: fg, align: "center" });
      g.t(String((+ch + 1) % 10), dx, dy + dh - 8.5 * sc, dw, 7 * sc, { mono: true, color: fg, a: 0.25, align: "center" });
    });
    g.t("km", x + w - unit - 2 * sc, y + h / 2 - 5.5 * sc, unit, 8.5 * sc, { bold: true, color: "#CFC7B3", align: "center" });
    return { x, w, h };
  }
  const txt = km == null ? "—" : num(km), fs = 22 * sc;
  w = Math.max(120 * sc, estW(txt, fs, false) + 60 * sc); const h = 34 * sc, x = right - w;
  g.rr(x - 3 * sc, y - 3 * sc, w + 6 * sc, h + 6 * sc, 12 * sc, "#3CB4FF", 0.08);
  g.rr(x, y, w, h, 10 * sc, "#0A1824");
  g.stroke(x, y, w, h, 10 * sc, "#50C8FF", 0.3, 1);
  g.t("ODO", x + 9 * sc, y + h / 2 - 4 * sc, 30 * sc, 7.5 * sc, { bold: true, color: "#5FC8FF", align: "left" });
  g.t(txt, x + 32 * sc, y + (h - fs * 1.25) / 2, w - 32 * sc - 26 * sc, fs, { light: true, color: "#E8F6FF", align: "center" });
  g.t("km", x + w - 24 * sc, y + h / 2 - 4 * sc, 18 * sc, 9 * sc, { color: "#5FC8FF", align: "center" });
  return { x, w, h };
}
function odoBlock(g, s, M, y, compact) {
  if (compact) {
    g.t("عداد المسافة", 200, y + 1, 124, 9.5, { a: MUT });
    const o = odoDisplay(g, s, M.cur ? M.cur.km : null, 324, y + 14.5, 0.6);
    g.hit(o.x, y + 8, o.w, 30, "odostyle");
    g.t(M.cur ? `آخر قراءة ${agoText(M.ago)}` : "لا توجد قراءة", 120, y + 40, 204, 9.5, { a: M.cur && M.ago > 14 ? 1 : MUT, color: M.cur && M.ago > 14 ? AMB : INK });
    btn(g, "تحديث العداد ✎", 14, y + 12, 100, "edit-odo");
    return;
  }
  g.t("عداد المسافة", 160, y + 6, 164, 10.5, { a: MUT });
  const o = odoDisplay(g, s, M.cur ? M.cur.km : null, 324, y + 19, 0.84);
  g.hit(o.x, y + 18, o.w, 38, "odostyle");
  const late = M.cur && M.ago > 14;
  g.t(M.cur ? `آخر قراءة ${agoText(M.ago)} · ${late ? "متأخرة" : "التذكير " + inDays(M.nextRemind)}` : "لا توجد قراءة بعد", 120, y + 54, 204, 9.5, { color: late ? AMB : INK, a: late ? 1 : MUT });
  btn(g, "تحديث العداد ✎", 224, y + 70, 100, "edit-odo");
  carImg(g, 10, y + 10, 130, s);
}
function maintFooter(g, s, M, y) {
  const last = s.oil.lastKm != null ? `آخر تغيير عند ${num(s.oil.lastKm)} كم${s.oil.lastDate ? " · " + gText(parse(s.oil.lastDate)) : ""}` : "";
  g.t(last, 110, y + 5, 214, 10, { a: MUT });
  if (undoFor(s, "oil")) btn(g, "تراجع ↶", 14, y, 90, "undo", { color: AMB });
  else if (M.cur) btn(g, "غيّرت الزيت ↻", 14, y, 90, "oil");
}
function maintPage(g, s, M, y0 = 30) {
  odoBlock(g, s, M, y0, false);
  SEP(g, y0 + 100);
  oilBlock(g, s, M, y0 + 106, false);
  maintFooter(g, s, M, y0 + 196);
  SEP(g, y0 + 226);
  const row = (label, val, y) => { g.t(label, 150, y, 174, 11, { a: MUT }); g.t(val, 14, y, 160, 11, { bold: true, align: "left" }); };
  row("مشيت هذا الشهر", M.month != null ? `${num(M.month)} كم` : "—", y0 + 234);
  row("التغيير القادم عند", M.next != null ? `${num(M.next)} كم` : "—", y0 + 254);
  const L = s.log.filter((l) => l.t === "oil").slice(-1)[0];
  row("آخر سجل صيانة", L ? `${gText(parse(L.d))}${L.place ? " · " + L.place : ""}${L.cost ? " · " + L.cost + " ر.س" : ""}` : "—", y0 + 274);
  row("عدد سجلات الصيانة", String(s.log.length), y0 + 294);
}

function drawLarge(s, D, M) {
  const g = canvas(338, 354); g.bg();
  band(g, s, { tabs: true });
  if (s.ui.tab === "maint") maintPage(g, s, M); else docsPage(g, s, D);
  return g;
}
function drawXL(s, D, M) {
  const g = canvas(338, 547); g.bg();
  band(g, s, { info: [s.car.name, ((s.car.sub || "").match(/\d{4}/) || [""])[0]].filter(Boolean).join(" · ") });
  docsPage(g, s, D);
  SEP(g, 352);
  odoBlock(g, s, M, 358, true);
  SEP(g, 410);
  oilBlock(g, s, M, 414, true);
  maintFooter(g, s, M, 514);
  return g;
}
function drawMedium(s, D, M) {
  const g = canvas(338, 158); g.bg();
  band(g, s, { h: 28, fs: 11.5, info: s.car.name });
  const near = known(D).slice(0, 3);
  for (const d of D) if (d.missing && near.length < 3) near.push(d);
  let y = 35;
  const row = (dot, name, val, unit, c) => {
    g.ell(316, y + 7, 7, 7, dot);
    g.t(name, 200, y + 1, 110, 11.5);
    g.t(val, 172, y, 58, 14, { bold: true, color: c, align: "left" });
    g.t(unit, 150, y + 3, 20, 9.5, { a: MUT, align: "left" });
    y += 21;
  };
  for (const d of near) d.missing ? row("#888888", d.name, "—", "", INK) : row(col(d.days), d.name, d.days >= 0 ? num(d.days) : "منتهٍ", d.days >= 0 ? "يوم" : "", col(d.days));
  if (M.remain != null) row(M.color, "الزيت", M.remain >= 0 ? num(M.remain) : "−" + num(-M.remain), "كم", M.color);
  else row("#888888", "الزيت", "—", "", INK);
  const n = s.fines.count || 0;
  g.ell(316, y + 7, 7, 7, n ? BAD : GRN);
  g.t("المخالفات", 200, y + 1, 110, 11.5);
  roundBtn(g, "+", 150, y - 1, 19, "fine+");
  g.t(String(n), 170, y - 1, 18, 14, { bold: true, color: n ? BAD : GRN, align: "center" });
  roundBtn(g, "−", 189, y - 1, 19, "fine-");
  carImg(g, 12, 34, 128, s);
  if (s.car.plateStyle === "long") plateLong(g, s, 16, 94, 120); else plate(g, s, 30, 89, 0.78);
  return g;
}
function drawSmall(s, D, M) {
  const g = canvas(158, 158); g.bg();
  band(g, s, { h: 26, fs: 11 });
  const d = known(D)[0];
  if (!d) {
    g.t("أهلًا 👋", 13, 34, 132, 20, { bold: true });
    g.t("افتح السكربت وأدخل", 13, 62, 132, 11, { a: MUT });
    g.t("تواريخ وثائق سيارتك", 13, 78, 132, 11, { a: MUT });
    carImg(g, 66, 112, 82, s);
    return g;
  }
  const c = col(d.days);
  g.t(d.days >= 0 ? num(d.days) : "منتهٍ", 13, 32, 132, 34, { bold: true, color: c });
  const nw = estW(d.days >= 0 ? num(d.days) : "منتهٍ", 34, true);
  if (d.days >= 0) g.t("يوم", 13, 50, 132 - nw - 4, 11);
  g.t(`على ${d.name}`, 13, 76, 132, 11.5, { bold: true });
  if (M.remain != null) g.t(M.remain > 0 ? `الزيت بعد ${num(M.remain)} كم` : "حان تغيير الزيت", 13, 92, 132, 10, { bold: true, color: M.color === GRN ? INK : M.color, a: M.color === GRN ? MUT : 1 });
  carImg(g, 66, 112, 82, s);
  const n = s.fines.count || 0;
  if (n) { g.rr(12, 134, 58, 17, 7, BAD, 0.15); g.t(`${n} مخالفة`, 12, 136.5, 58, 10, { bold: true, color: BAD, align: "center" }); }
  return g;
}

// طبقة الأزرار فوق الصورة: مربعات شفافة بنفس مواضع الرسم
function overlay(w, g, base) {
  const k = g.k, W = g.bw * k;
  const hits = g.hits.map((h) => ({ ...h, x: Math.max(0, h.x), y: Math.max(0, h.y) })).sort((a, b) => a.y - b.y || a.x - b.x);
  const rows = [];
  for (const h of hits) { const r = rows.find((r) => Math.abs(r.y - h.y) < 0.5 && Math.abs(r.h - h.h) < 0.5); if (r) r.items.push(h); else rows.push({ y: h.y, h: h.h, items: [h] }); }
  let cy = 0;
  for (const r of rows) {
    if (r.y < cy) continue; // تداخل عمودي: نتجاوز (لا يحدث في التصميم)
    if (r.y - cy > 0.3) w.addSpacer((r.y - cy) * k);
    const row = w.addStack(); row.layoutHorizontally(); row.size = new Size(W, r.h * k); row.spacing = 0;
    let cx = 0;
    for (const h of r.items.sort((a, b) => a.x - b.x)) {
      if (h.x < cx) continue;
      if (h.x - cx > 0.3) row.addSpacer((h.x - cx) * k);
      const b = row.addStack(); b.size = new Size(h.w * k, h.h * k); b.backgroundColor = new Color("#000000", 0.012);
      if (h.id.startsWith("edit-")) b.url = base + "&edit=" + h.id.slice(5);
      else b.setAction(h.id, { id: h.id });
      cx = h.x + h.w;
    }
    row.addSpacer();
    cy = r.y + r.h;
  }
  w.addSpacer();
}

function lockLines(s, D, M) {
  const d = known(D)[0] || { name: "أدخل التواريخ", days: 0, missing: true };
  const n = s.fines.count || 0;
  return [
    `سيارتي${n ? ` · ${n} مخالفة` : ""}`,
    d.missing ? d.name : d.days >= 0 ? `${d.name} ${inDays(d.days)}` : `${d.name} منتهية`,
    M.remain != null ? (M.remain > 0 ? `الزيت بعد ${num(M.remain)} كم` : "حان تغيير الزيت") : "",
  ];
}
function build(family, s, today) {
  const D = docs(s, today), M = oilModel(s, today);
  const w = new ListWidget(); w.spacing = 0;
  const base = "scriptable:///run/" + encodeURIComponent(Script.name()) + "?open=1";
  w.url = base + "&edit=1";
  const mid = new Date(today.getTime() + DAY + 60e3);
  let next = Math.min(mid.getTime(), Date.now() + 3 * 3600e3);
  if (s.undo && Date.now() - s.undo.at < 120000) next = Math.min(next, s.undo.at + 125000);
  w.refreshAfterDate = new Date(next);
  if (String(family).startsWith("accessory")) {
    const L = lockLines(s, D, M);
    if (family === "accessoryInline") { w.addText(L[1]); return w; }
    w.addAccessoryWidgetBackground = true;
    if (family === "accessoryCircular") {
      const d = known(D)[0] || { name: "سيارتي", days: null };
      const a = w.addText(d.days == null ? "—" : d.days >= 0 ? num(d.days) : "!"); a.font = Font.boldSystemFont(20); a.centerAlignText(); a.minimumScaleFactor = 0.6;
      const b = w.addText(d.name.split(" ")[0]); b.font = Font.systemFont(9); b.centerAlignText(); b.minimumScaleFactor = 0.6;
      return w;
    }
    w.setPadding(4, 8, 4, 8);
    L.forEach((t, i) => { if (!t) return; const r = w.addStack(); r.addSpacer(); const x = r.addText(t); x.font = i ? Font.systemFont(12) : Font.boldSystemFont(13); x.lineLimit = 1; x.minimumScaleFactor = 0.7; });
    return w;
  }
  w.setPadding(0, 0, 0, 0); w.backgroundColor = new Color("#16171b");
  const fam = String(family || "large");
  const g = fam === "small" ? drawSmall(s, D, M) : fam === "medium" ? drawMedium(s, D, M) : fam === "large" ? drawLarge(s, D, M) : drawXL(s, D, M); // أي مقاس آخر (extraLarge…) هو الأكبر
  w.backgroundImage = g.c.getImage();
  overlay(w, g, base);
  globalThis.__lastG = g;
  return w;
}

// ---------------- التنبيهات ----------------
async function notify(s, today) {
  if (typeof Notification === "undefined") return;
  const D = docs(s, today), M = oilModel(s, today), now = Date.now(), plan = [];
  const at9 = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 9, 0).getTime();
  for (const d of D) if (!d.missing) for (const b of [30, 7, 0]) {
    const t = at9(new Date(d.end.getTime() - b * DAY));
    if (t > now) plan.push({ id: `${d.key}-${iso(d.end)}-${b}`, at: t, title: `سيارتي · ${d.name}`, body: b ? `تنتهي ${inDays(b)} · ${gShort(d.end)}` : `تنتهي اليوم · ${gShort(d.end)}` });
  }
  // تذكير قراءة العداد كل أسبوعين (الساعة 10 صباحًا)
  const lastD = M.cur ? parse(M.cur.d) : today;
  let r = new Date(lastD.getTime() + 14 * DAY); r.setHours(10, 0, 0, 0);
  if (r.getTime() <= now) { r = new Date(today.getTime() + DAY); r.setHours(10, 0, 0, 0); }
  for (let i = 0; i < 3; i++) plan.push({ id: `odo-${iso(r)}`, at: r.getTime() + i * 14 * DAY, title: "سيارتي · قراءة العداد", body: "مرّ أسبوعان · اضغط وأدخل قراءة العداد", url: "odo" });
  const sig = "v1|" + Script.name() + "|" + plan.map((p) => p.id + "@" + p.at).join("|");
  const KEY = "mycar_notif_sig";
  if (!(Keychain.contains(KEY) && Keychain.get(KEY) === sig)) {
    const pend = (await Notification.allPending()).filter((n) => n.threadIdentifier === THREAD && !n.identifier.startsWith("mycar-oil")).map((n) => n.identifier);
    if (pend.length) await Notification.removePending(pend);
    for (const p of plan) {
      const n = new Notification(); n.identifier = "mycar-" + p.id; n.threadIdentifier = THREAD; n.title = p.title; n.body = p.body; n.sound = "default";
      n.setTriggerDate(new Date(p.at));
      n.openURL = "scriptable:///run/" + encodeURIComponent(Script.name()) + "?open=1&edit=" + (p.url || "1");
      await n.schedule();
    }
    Keychain.set(KEY, sig);
  }
  // الزيت: عند بلوغ 1000 ثم 300 كم ثم التجاوز
  let changed = false;
  if (M.remain != null) for (const th of [1000, 300, 0]) {
    if (M.remain <= th && !(s.oil.notified || []).includes(th)) {
      s.oil.notified = [...(s.oil.notified || []), th]; changed = true;
      const n = new Notification(); n.identifier = "mycar-oil-" + th + "-" + s.oil.lastKm; n.threadIdentifier = THREAD; n.sound = "default";
      n.title = "سيارتي · الزيت";
      n.body = th === 0 ? `تجاوزت موعد تغيير الزيت بـ ${num(-M.remain)} كم` : `باقي ${num(M.remain)} كم على تغيير الزيت${M.pred ? " · تقريبًا " + gShort(M.pred) : ""}`;
      n.setTriggerDate(new Date(now + 3000)); await n.schedule();
    }
  }
  if (changed) save(s);
}

// ---------------- شاشة «بيانات سيارتي» ----------------
function esc(x) { return String(x == null ? "" : x).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }
function editorHTML(s, focus, msg) {
  const D = s.docs, today = iso(new Date());
  const hasCar = !!img("car"), hasLogo = !!img("logo");
  const R = [...s.odo].sort((a, b) => b.d.localeCompare(a.d));
  const f = (label, id, val, type = "date", extra = "") => `<label><span>${label}</span><input id="${id}" type="${type}" value="${esc(val)}" ${type === "number" ? 'inputmode="numeric"' : ""} ${extra}></label>`;
  const sel = (label, id, val, opts) => `<label><span>${label}</span><select id="${id}">${opts.map((o) => `<option ${String(o[0]) === String(val) ? "selected" : ""} value="${esc(o[0])}">${esc(o[1])}</option>`).join("")}</select></label>`;
  const yrs = (n) => Array.from({ length: n }, (_, i) => [i + 1, `${i + 1} ${i ? (i + 1 <= 10 && i + 1 >= 3 ? "سنوات" : "سنتان") : "سنة"}`]);
  const logRows = s.log.map((l, i) => `<div class="lg" data-i="${i}"><div class="lh"><b>${l.t === "oil" ? "تغيير زيت" : "صيانة"}</b> <span>${esc(l.d)} · ${l.km != null ? Number(l.km).toLocaleString("en-US") + " كم" : ""}</span><a href="#" onclick="this.closest('.lg').remove();return false">حذف</a></div>
    <div class="row2"><input class="lp" placeholder="المكان" value="${esc(l.place)}"><input class="lc" placeholder="التكلفة" inputmode="decimal" value="${esc(l.cost)}"></div>
    <input class="ld" type="hidden" value="${esc(l.d)}"><input class="lk" type="hidden" value="${esc(l.km)}"><input class="lt" type="hidden" value="${esc(l.t)}"></div>`).join("");
  const odoRows = R.slice(0, 6).map((r) => `<div class="od" data-d="${esc(r.d)}" data-k="${r.km}"><span>${esc(r.d)}</span><b>${Number(r.km).toLocaleString("en-US")} كم</b><a href="#" onclick="this.closest('.od').remove();return false">حذف</a></div>`).join("");
  return `<!doctype html><html dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1"><style>
*{box-sizing:border-box}body{margin:0;font-family:-apple-system,system-ui;background:#0b0c0e;color:#F5F4F0;padding-bottom:110px}
.hd{background:${s.car.band || RED};color:#fff;padding:16px 18px 12px;font-size:20px;font-weight:700;position:sticky;top:0;z-index:2}.hd small{display:block;font-size:12px;opacity:.85;font-weight:400}
h3{font-size:13px;color:rgba(245,244,240,.55);margin:18px 18px 6px;font-weight:600}.g{background:#1a1c20;border-radius:14px;margin:0 12px;padding:2px 0}
label{display:flex;align-items:center;gap:10px;padding:10px 14px;border-bottom:1px solid rgba(255,255,255,.06)}label:last-child{border-bottom:0}label span{flex:1;font-size:15px}
input,select{background:rgba(255,255,255,.08);color:#fff;border:0;border-radius:9px;padding:8px 10px;font-size:15px;font-family:inherit;min-width:0;width:150px;text-align:left;direction:ltr}
input[type=text]{direction:rtl;text-align:right}select{direction:rtl;text-align:right}
.focus{outline:2px solid ${AMB}}
.od{display:flex;gap:10px;align-items:center;padding:9px 14px;border-bottom:1px solid rgba(255,255,255,.06);font-size:14px}.od span{flex:1;color:rgba(245,244,240,.6)}
a{color:${BAD};text-decoration:none;font-size:13px}
.lg{padding:10px 14px;border-bottom:1px solid rgba(255,255,255,.06)}.lh{display:flex;gap:8px;align-items:center;font-size:14px;margin-bottom:6px}.lh span{flex:1;color:rgba(245,244,240,.6);font-size:12.5px}
.row2{display:flex;gap:8px}.row2 input{flex:1;width:auto;direction:rtl;text-align:right}
.add{display:block;text-align:center;color:${AMB};padding:11px;font-size:14px}
.sv{position:fixed;bottom:0;left:0;right:0;padding:12px 14px 28px;background:linear-gradient(transparent,#0b0c0e 30%)}.sv button{width:100%;background:${s.car.band || RED};color:#fff;border:0;border-radius:14px;padding:14px;font-size:17px;font-weight:700;font-family:inherit}
.msg{background:rgba(74,222,128,.15);color:${GRN};margin:12px;border-radius:12px;padding:10px 14px;font-size:14px;font-weight:600}
.note{font-size:12px;color:rgba(245,244,240,.5);margin:6px 18px}
.odo{padding:12px 0 2px}.sw{display:flex;gap:4px;background:rgba(255,255,255,.08);border-radius:10px;padding:3px;margin:0 auto 12px;width:max-content}.sw a{color:#fff;opacity:.6;padding:6px 18px;border-radius:8px;font-size:14px}.sw a.on{background:${s.car.band || RED};opacity:1;font-weight:700}
.drums{display:flex;gap:5px;justify-content:center;align-items:center;direction:ltr;background:linear-gradient(#3a3a3a,#141414);border-radius:14px;box-shadow:inset 0 2px 8px #000,0 0 0 3px #6b6457;padding:8px 10px;margin:0 14px}
.dc{display:flex;flex-direction:column;align-items:center}.ar{color:#fff;opacity:.55;font-size:14px;padding:4px 10px}
.dr{width:38px;height:150px;overflow-y:scroll;scroll-snap-type:y mandatory;border-radius:5px;background:linear-gradient(#000,#3a3a3a 40%,#3a3a3a 60%,#000);box-shadow:inset 0 0 0 1px #000;scrollbar-width:none;-webkit-mask-image:linear-gradient(transparent,#000 30%,#000 70%,transparent)}.dr::-webkit-scrollbar{display:none}
.dr div{height:50px;display:flex;align-items:center;justify-content:center;font:700 32px/1 ui-monospace,Menlo,monospace;color:#f2efe6;scroll-snap-align:center}.dr div:first-child{margin-top:50px}.dr div:last-child{margin-bottom:50px}
.dr.last{background:linear-gradient(#8f8878,#fffdf6 40%,#fffdf6 60%,#8f8878)}.dr.last div{color:#111}.kmu{color:#cfc7b3;font-weight:700;font-size:12px;margin-left:4px}
.hint{text-align:center;font-size:12px;color:rgba(245,244,240,.5);margin:10px}
.lcd{display:flex;align-items:baseline;gap:10px;justify-content:center;background:linear-gradient(#071018,#0b1a26);border-radius:12px;box-shadow:inset 0 0 0 1px rgba(80,200,255,.3),0 0 22px rgba(60,180,255,.18);padding:12px 16px;margin:0 14px;direction:ltr}
.lcd .o{font-weight:700;font-size:11px;color:#5fc8ff;letter-spacing:1px}.lcd #lcdv{font-weight:200;font-size:40px;color:#e8f6ff;letter-spacing:1px;text-shadow:0 0 10px rgba(120,210,255,.6);font-variant-numeric:tabular-nums;min-width:150px;text-align:center}.lcd .u{color:#5fc8ff;font-size:13px}
.pad{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:12px 14px 4px;direction:ltr}.pad a{height:50px;border-radius:13px;background:rgba(255,255,255,.1);display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:300;color:#fff}
.diff{text-align:center;font-size:13px;color:rgba(245,244,240,.6);margin:10px 14px}.diff b{color:#F5F4F0}
.pk{display:flex;align-items:center;gap:8px;padding:10px 14px;border-bottom:1px solid rgba(255,255,255,.06)}.pk:last-child{border-bottom:0}.pk span{flex:1;font-size:15px}.pk small{display:block;font-size:11.5px;opacity:.55}
.b{background:rgba(255,255,255,.1);color:#fff;border-radius:9px;padding:7px 10px;font-size:13px}
.upd{background:rgba(96,165,250,.14);border:1px solid rgba(96,165,250,.35);margin:12px;border-radius:14px;padding:12px 14px;font-size:14px}.upd small{display:block;opacity:.65;font-size:12px;margin-top:4px}.upd a{display:block;text-align:center;background:#3B82F6;color:#fff;border-radius:11px;padding:11px;margin-top:10px;font-weight:700;text-decoration:none}
.ver{text-align:center;font-size:12px;opacity:.45;margin:18px 0 30px}.ver a{color:inherit}
</style></head><body><div class="hd">بيانات سيارتي<small>${esc([s.car.name, s.car.sub].filter(Boolean).join(" · "))}</small></div>
${msg ? `<div class="msg">${esc(msg)}</div>` : ""}
${hasUpdate(s) ? `<div class="upd"><b>يوجد إصدار جديد ${esc(s.upd.latest)}</b>${s.upd.notes ? `<small>${esc(s.upd.notes)}</small>` : ""}<a href="car://update">تحديث الآن</a><small>بياناتك تبقى كما هي.</small></div>` : ""}
<h3>عداد المسافة</h3><div class="g odo">
<div class="sw"><a href="#" id="swM" onclick="return mode('mech')">قديم</a><a href="#" id="swD" onclick="return mode('digital')">حديث</a></div>
<div id="mech"><div class="drums">${Array.from({ length: 6 }, (_, i) => `<div class="dc"><a href="#" class="ar" onclick="return bump(${i},1)">▲</a><div class="dr${i === 5 ? " last" : ""}" id="dr${i}" data-i="${i}">${Array.from({ length: 30 }, (_, j) => `<div>${j % 10}</div>`).join("")}</div><a href="#" class="ar" onclick="return bump(${i},-1)">▼</a></div>`).join("")}<span class="kmu">km</span></div>
<div class="hint">اسحب كل عجلة للأعلى أو للأسفل، أو اضغط ▲ ▼</div></div>
<div id="digital"><div class="lcd"><span class="o">ODO</span><span id="lcdv">0</span><span class="u">km</span></div>
<div class="pad">${["1","2","3","4","5","6","7","8","9","⌫","0","C"].map((k) => `<a href="#" onclick="return key('${k}')">${k}</a>`).join("")}</div></div>
<div class="diff" id="diff"></div>
${f("تاريخ القراءة", "odoD", today)}<input type="hidden" id="odoKm" value=""></div>
${odoRows ? `<div class="note">آخر القراءات</div><div class="g" id="odoList">${odoRows}</div>` : '<div id="odoList"></div>'}
<h3>الزيت</h3><div class="g">${f("قراءة العداد عند آخر تغيير", "oilKm", s.oil.lastKm ?? "", "number")}${f("تاريخ آخر تغيير", "oilD", s.oil.lastDate || "")}${f("التغيير كل (كم)", "oilI", s.oil.interval, "number")}</div>
<h3>الوثائق</h3><div class="g">${f("انتهاء الاستمارة", "istE", D.istimara.end)}${sel("مدة تجديد الاستمارة", "istY", D.istimara.years, yrs(3))}
${f("انتهاء التأمين", "insE", D.insurance.end)}${f("شركة التأمين", "insC", D.insurance.company, "text")}${sel("نوع التغطية", "insV", D.insurance.cover, [["طرف ثالث", "طرف ثالث"], ["شامل", "شامل"]])}
${f("تاريخ آخر فحص دوري", "inspL", D.inspection.last)}${sel("صلاحية الفحص", "inspM", D.inspection.months, [[12, "سنة"], [24, "سنتان"], [36, "3 سنوات"]])}
${f("انتهاء رخصة القيادة", "licE", D.license.end)}${sel("مدة تجديد الرخصة", "licY", D.license.years, yrs(10))}</div>
<h3>المخالفات</h3><div class="g">${f("عدد غير المسددة", "fN", s.fines.count, "number")}${f("المبلغ الإجمالي (ر.س)", "fA", s.fines.amount || "", "number")}</div>
<h3>سجل الصيانة</h3><div class="g" id="log">${logRows || '<div class="note" style="padding:10px 4px">يُضاف تلقائيًا عند الضغط على «غيّرت الزيت»</div>'}</div>
<a href="#" class="add" onclick="addLog();return false">+ إضافة سجل صيانة</a>
<h3>السيارة</h3><div class="g">${f("الاسم", "cN", s.car.name, "text")}${f("الوصف", "cS", s.car.sub, "text")}${f("حروف اللوحة (بالعربي)", "pA", s.car.plateAr, "text", 'oninput="autoEn()"')}${f("أرقام اللوحة (1–4)", "pN", s.car.plateNum, "text", 'inputmode="numeric" maxlength="4" oninput="this.value=this.value.replace(/[^0-9]/g,\'\').slice(0,4)"')}${f("الحروف بالإنجليزي (تلقائي)", "pE", s.car.plateEn || plateEnFrom(s.car.plateAr), "text")}${sel("شكل اللوحة", "pS", s.car.plateStyle || "long", [["long", "طولية"], ["short", "قصيرة (مربعة)"]])}
<label><span>لون الشريط</span><input id="cB" type="color" value="${esc(s.car.band || "#EB0A1E")}" style="width:70px;height:36px;padding:2px"></label>
<label><span>لون رسم السيارة<br><small style="opacity:.55">يُستخدم إن لم تختر صورة</small></span><input id="cP" type="color" value="${esc(s.car.paint || "#A9BDD0")}" style="width:70px;height:36px;padding:2px"></label></div>
<h3>صورة السيارة والشعار</h3><div class="g">
<div class="pk"><span>صورة السيارة<small>${hasCar ? "✓ محفوظة" : "رسم عام حاليًا"}</small></span><a class="b" href="#" onclick="return pick('car','files')">من الملفات</a><a class="b" href="#" onclick="return pick('car','photos')">من الصور</a>${hasCar ? `<a href="#" onclick="return pick('car','remove')">إزالة</a>` : ""}</div>
<div class="pk"><span>الشعار<small>${hasLogo ? "✓ محفوظ" : "أيقونة سيارة حاليًا"}</small></span><a class="b" href="#" onclick="return pick('logo','files')">من الملفات</a><a class="b" href="#" onclick="return pick('logo','photos')">من الصور</a>${hasLogo ? `<a href="#" onclick="return pick('logo','remove')">إزالة</a>` : ""}</div></div>
<div class="note">الأفضل صورة مفرّغة (PNG): اضغط مطولًا على السيارة في تطبيق الصور، ثم «مشاركة» ← «حفظ في الملفات». احفظ بياناتك أولًا قبل اختيار الصور.</div>
<div class="sv"><button onclick="go()">حفظ</button></div>
<div class="ver">سيارتي ${VERSION} · <a href="car://check">التحقق من التحديثات</a></div>
<script>
const $=id=>document.getElementById(id);
const PL=${JSON.stringify(PL)};function autoEn(){$('pE').value=[...$('pA').value.replace(/[\\sـ]/g,'')].map(c=>PL[c]||'').reverse().join('')}
const PREV=${R.length ? R[0].km : "null"};let ODO=${R.length ? R[0].km : 0},TOUCH=false,MODE='${s.car.odoStyle === "digital" ? "digital" : "mech"}';
const fmt=n=>Number(n).toLocaleString('en-US');
function setOdo(n,touch){ODO=Math.max(0,Math.min(9999999,Math.round(n)||0));if(touch)TOUCH=true;$('odoKm').value=TOUCH?ODO:'';$('lcdv').textContent=fmt(ODO);
 $('diff').innerHTML=!TOUCH?(PREV!=null?'القراءة الحالية '+fmt(PREV)+' كم · غيّرها لإضافة قراءة جديدة':'أدخل قراءة العداد'):(PREV!=null?'القراءة السابقة '+fmt(PREV)+' · الفرق <b>'+(ODO-PREV>=0?'+':'')+fmt(ODO-PREV)+' كم</b>':'القراءة الجديدة <b>'+fmt(ODO)+' كم</b>')}
function drumsFrom(n){const d=String(n).padStart(6,'0').slice(-6);for(let i=0;i<6;i++){const e=$('dr'+i);e.dataset.lock=1;e.scrollTop=(10+ +d[i])*50;setTimeout(()=>e.dataset.lock=0,80)}}
function readDrums(){let v='';for(let i=0;i<6;i++){const e=$('dr'+i);v+=Math.round(e.scrollTop/50)%10}return +v}
function bump(i,d){const e=$('dr'+i);e.scrollTop=(10+((Math.round(e.scrollTop/50)%10)+d+10)%10)*50;setOdo(readDrums(),true);return false}
for(let i=0;i<6;i++){const e=$('dr'+i);let t;e.addEventListener('scroll',()=>{clearTimeout(t);t=setTimeout(()=>{if(e.dataset.lock==1)return;const k=Math.round(e.scrollTop/50)%10;if(e.scrollTop<250||e.scrollTop>1150){e.dataset.lock=1;e.scrollTop=(10+k)*50;setTimeout(()=>e.dataset.lock=0,60)}setOdo(readDrums(),true)},120)})}
let TYPED='';function key(k){if(k==='C'){TYPED='';setOdo(0,true)}else if(k==='⌫'){TYPED=String(TOUCH?ODO:'').slice(0,-1);setOdo(+TYPED||0,true)}else{TYPED=(TOUCH?String(ODO):'')+k;if(TYPED.length>7)return false;setOdo(+TYPED,true)}return false}
function mode(m){MODE=m;$('mech').style.display=m==='mech'?'':'none';$('digital').style.display=m==='digital'?'':'none';$('swM').className=m==='mech'?'on':'';$('swD').className=m==='digital'?'on':'';if(m==='mech')drumsFrom(ODO);return false}
mode(MODE);setOdo(ODO,false);
function pick(w,src){location.href='car://pick/'+w+'/'+src;return false}
function addLog(){const d=document.createElement('div');d.className='lg';d.innerHTML='<div class="lh"><b>صيانة جديدة</b><span></span><a href="#" onclick="this.closest(\\'.lg\\').remove();return false">حذف</a></div><div class="row2"><input class="ld2" type="date" value="${today}"><input class="lk2" placeholder="العداد" inputmode="numeric"></div><div class="row2" style="margin-top:6px"><input class="lp" placeholder="المكان"><input class="lc" placeholder="التكلفة" inputmode="decimal"></div><input class="lt" type="hidden" value="other">';$('log').appendChild(d)}
function go(){const n=v=>v===''||v==null?null:Number(String(v).replace(/[^0-9.]/g,''));
const o={odoKm:n($('odoKm').value),odoD:$('odoD').value,odo:[...document.querySelectorAll('.od')].map(e=>({d:e.dataset.d,km:+e.dataset.k})),
oil:{lastKm:n($('oilKm').value),lastDate:$('oilD').value||null,interval:n($('oilI').value)||10000},
docs:{istimara:{end:$('istE').value,years:+$('istY').value},insurance:{end:$('insE').value,years:1,company:$('insC').value,cover:$('insV').value},inspection:{last:$('inspL').value,months:+$('inspM').value},license:{end:$('licE').value,years:+$('licY').value}},
fines:{count:n($('fN').value)||0,amount:n($('fA').value)||0},
log:[...document.querySelectorAll('.lg')].map(e=>{const q=c=>e.querySelector(c);return{d:(q('.ld')||q('.ld2')).value,km:n((q('.lk')||q('.lk2')).value),t:q('.lt').value,place:q('.lp').value,cost:q('.lc').value}}),
car:{name:$('cN').value,sub:$('cS').value,plateAr:$('pA').value,plateNum:$('pN').value,plateEn:$('pE').value,plateStyle:$('pS').value,band:$('cB').value,paint:$('cP').value,odoStyle:MODE}};
location.href='car://save/'+encodeURIComponent(JSON.stringify(o))}
${focus === "odo" ? "window.scrollTo(0,0)" : ""}
</script></body></html>`;
}
function applyEdit(s, o) {
  const ok = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d || "");
  s.odo = (o.odo || []).filter((r) => ok(r.d) && isFinite(r.km));
  if (o.odoKm != null && o.odoKm > 0) { s.odo = s.odo.filter((r) => r.d !== (ok(o.odoD) ? o.odoD : iso(new Date()))); s.odo.push({ d: ok(o.odoD) ? o.odoD : iso(new Date()), km: o.odoKm }); }
  const prevOil = s.oil.lastKm;
  s.oil.lastKm = o.oil.lastKm; s.oil.lastDate = ok(o.oil.lastDate) ? o.oil.lastDate : null; s.oil.interval = o.oil.interval || 10000;
  if (prevOil !== s.oil.lastKm) s.oil.notified = [];
  for (const k of ["istimara", "insurance", "license"]) if (ok(o.docs[k].end)) s.docs[k] = { ...s.docs[k], ...o.docs[k] };
  if (ok(o.docs.inspection.last)) s.docs.inspection = { ...o.docs.inspection };
  s.fines = { count: Math.max(0, Math.round(o.fines.count || 0)), amount: o.fines.amount || 0 };
  s.log = (o.log || []).filter((l) => ok(l.d)).sort((a, b) => a.d.localeCompare(b.d));
  if (o.car) { o.car.plateNum = String(o.car.plateNum || "").replace(/[^0-9]/g, "").slice(0, 4) || s.car.plateNum; }
  s.car = { ...s.car, ...Object.fromEntries(Object.entries(o.car || {}).filter(([, v]) => String(v).trim())) };
  s.undo = null;
}
async function pickImage(which, src) {
  const dest = FM.joinPath(FM.documentsDirectory(), which === "car" ? CAR_FILE : LOGO_FILE);
  if (src === "remove") { if (FM.fileExists(dest)) FM.remove(dest); delete IMG[which]; return "تمت الإزالة"; }
  let im = null;
  if (src === "photos") im = await Photos.fromLibrary();
  else { const p = (await DocumentPicker.open(["public.image"]))[0]; if (p) im = Image.fromFile(p); }
  if (!im) return "";
  const max = which === "car" ? 900 : 300, sc = Math.min(1, max / Math.max(im.size.width, im.size.height));
  const dc = new DrawContext(); dc.size = new Size(Math.round(im.size.width * sc), Math.round(im.size.height * sc)); dc.opaque = false; dc.respectScreenScale = false;
  dc.drawImageInRect(im, new Rect(0, 0, dc.size.width, dc.size.height));
  FM.write(dest, Data.fromPNG(dc.getImage())); delete IMG[which];
  return which === "car" ? "✓ حُفظت صورة السيارة" : "✓ حُفظ الشعار";
}
async function editor(s, focus) {
  const wv = new WebView();
  wv.shouldAllowRequest = (req) => {
    const u = String(req.url);
    if (u.startsWith("car://pick/")) {
      const [, , , which, src] = u.split("/");
      pickImage(which, src).then((m) => wv.loadHTML(editorHTML(s, "", m))).catch((e) => wv.loadHTML(editorHTML(s, "", "تعذر اختيار الصورة: " + e)));
      return false;
    }
    if (u === "car://update") {
      wv.loadHTML(editorHTML(s, "", "جارٍ التحديث…"));
      installUpdate(s).then((v) => wv.loadHTML(editorHTML(s, "", `✓ تم التحديث إلى ${v} · أغلق هذه الشاشة وافتح السكربت من جديد`))).catch((e) => wv.loadHTML(editorHTML(s, "", "تعذر التحديث: " + (e.message || e))));
      return false;
    }
    if (u === "car://check") {
      checkUpdate(s, true).then(() => { save(s); wv.loadHTML(editorHTML(s, "", hasUpdate(s) ? "" : s.upd && s.upd.latest ? `✓ لديك آخر إصدار (${VERSION})` : "تعذر الاتصال · حاول لاحقًا")); });
      return false;
    }
    if (!u.startsWith("car://save/")) return true;
    try { applyEdit(s, JSON.parse(decodeURIComponent(u.slice(11)))); save(s); wv.loadHTML(editorHTML(s, "", "✓ تم الحفظ · سيتحدث الويدجت خلال لحظات")); }
    catch (e) { wv.loadHTML(editorHTML(s, "", "تعذر الحفظ: " + e)); }
    return false;
  };
  await wv.loadHTML(editorHTML(s, focus, ""));
  await wv.present(true);
  try { await notify(s, day0(new Date())); } catch (e) {}
}

// ---------------- التشغيل ----------------
if (typeof config !== "undefined") {
  const today = day0(new Date()), s = await load();
  await preload();
  const id = args.widgetAction && args.widgetAction.id;
  if (id && handle(s, id, today)) save(s);
  if (!id && await checkUpdate(s, false)) save(s);
  if (config.runsInWidget) {
    Script.setWidget(build(config.widgetFamily, s, today));
    try { await notify(s, today); } catch (e) {}
  } else if (!id) {
    const q = args.queryParameters || {};
    if (q.preview) { const w = build(q.preview, s, today); await (q.preview === "small" ? w.presentSmall() : q.preview === "medium" ? w.presentMedium() : q.preview === "extraLarge" ? w.presentExtraLarge() : w.presentLarge()); }
    else await editor(s, q.edit === "odo" ? "odo" : "");
  }
  Script.complete();
}
if (typeof module !== "undefined") module.exports = { DEF, docs, oilModel, handle, build, editorHTML, applyEdit, day0, iso };
