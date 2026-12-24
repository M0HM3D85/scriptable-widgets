// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: red; icon-glyph: car;
// سيارتي — الوثائق والزيت والمخالفات. البيانات في iCloud (my-car.json) وتُعدّل من داخل التطبيق.
// صورة السيارة والشعار يختارهما المستخدم من شاشة البيانات (my-car-car.png و my-car-logo.png).
const RED = "#EB0A1E", INK = "#F5F4F0", MUT = 0.55, GRN = "#4ADE80", AMB = "#F5B84B", BAD = "#FF5A5F";
const VERSION = "2.4.0";
// النسخة الخاصة تتحدّث عبر المزامنة من GitHub؛ العامة تتحدّث ذاتيًا (build_public.py يبدّل السطر التالي)
const PROFILE = "generic", SELF_UPDATE = true;
const REPO_RAW = "https://raw.githubusercontent.com/M0HM3D85/scriptable-widgets/main/my-car/";
const DAY = 864e5, FILE = "my-car.json", THREAD = "my-car", CAR_FILE = "my-car-car.png", LOGO_FILE = "my-car-logo.png";
const GM = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
const HM = ["محرم", "صفر", "ربيع الأول", "ربيع الآخر", "جمادى الأولى", "جمادى الآخرة", "رجب", "شعبان", "رمضان", "شوال", "ذو القعدة", "ذو الحجة"];
const DOW = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
const DEF = {
  v: 2,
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
  log: [], // [{d, km, t, items?, place, cost}]
  svc: {},
  svcEvery: {},
  svcNotified: [],
  bat12: { installed: null, lastTest: null },
  info: "",
  fuel: [],
  fuelPrices: { "91": 2.18, "95": 2.33, "98": 4.64, diesel: 1.79 },
  fuelType: "91",
  tank: 0,
  ui: { tab: "docs", hide: false },
  undo: null,
};

// ---------------- جدول الصيانة ----------------
// km: كل كم · mo: كل شهر (أيهما أسبق) · km2: المسافة بعد أول تسجيل
const SVC = {
  generic: [
    { key: "oil", name: "زيت المحرك والفلتر", short: "الزيت", km: 10000, mo: 12, kind: "تغيير" },
    { key: "tires", name: "فحص الإطارات والفرامل", short: "فحص الإطارات", km: 10000, mo: 6, kind: "فحص" },
    { key: "rotate", name: "تدوير الإطارات", short: "تدوير الإطارات", km: 10000, kind: "تدوير" },
    { key: "cabin", name: "فلتر المكيف", short: "فلتر المكيف", km: 20000, mo: 12, kind: "تغيير" },
    { key: "air", name: "فلتر هواء المحرك", short: "فلتر الهواء", km: 40000, mo: 48, kind: "تغيير" },
    { key: "brakeFluid", name: "زيت الفرامل", short: "زيت الفرامل", km: 40000, mo: 24, kind: "تغيير" },
    { key: "plugs", name: "البواجي", short: "البواجي", km: 100000, kind: "تغيير" },
  ],
};
// أنواع الوقود بألوان مضخات المحطات: 91 أخضر · 95 أحمر · 98 أزرق · ديزل أصفر
const FUELS = {
  "91": { big: "91", sub: "بنزين", c: "#2A7614", ink: "#FFFFFF", name: "بنزين 91" },
  "95": { big: "95", sub: "بنزين", c: "#D93B3F", ink: "#FFFFFF", name: "بنزين 95" },
  "98": { big: "98", sub: "بنزين", c: "#007BD5", ink: "#FFFFFF", name: "بنزين 98" },
  diesel: { big: "ديزل", sub: "", c: "#F8B913", ink: "#1A1A1A", name: "ديزل" },
};
const fuelOf = (t) => FUELS[t] || FUELS["91"];
const priceOf = (s, t) => +((s.fuelPrices || {})[t]) || 0;
const REF_KML = {
};
const BAT_NOTE = {
};
const INFO = {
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
  return migrate(base);
}
function migrate(s) {
  if (!(s.v >= 2)) {
    s.svc = s.svc || {};
    if (s.oil && s.oil.lastKm != null && !s.svc.oil) s.svc.oil = { lastKm: s.oil.lastKm, lastDate: s.oil.lastDate || null };
    s.v = 2;
  }
  s.svc = s.svc || {}; s.svcEvery = s.svcEvery || {}; s.svcNotified = s.svcNotified || [];
  if (s.fuelPrice > 0) { s.fuelPrices = { ...(s.fuelPrices || {}), [s.fuelType || "91"]: +s.fuelPrice }; delete s.fuelPrice; }
  if (!FUELS[s.fuelType]) s.fuelType = "91";
  return s;
}
function merge(a, b) { const o = { ...a }; for (const k of Object.keys(b)) o[k] = a[k] && typeof a[k] === "object" && !Array.isArray(a[k]) && b[k] && typeof b[k] === "object" ? merge(a[k], b[k]) : b[k]; return o; }
function save(s) { FM.writeString(PATH, JSON.stringify(s)); }

// ---------------- التحديثات (من GitHub مرة في اليوم) ----------------
function newer(a, b) { const x = String(a || "").split(".").map(Number), y = String(b || "").split(".").map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; }
const hasUpdate = (s) => !!(SELF_UPDATE && s.upd && newer(s.upd.latest, VERSION));
async function checkUpdate(s, force) {
  if (!SELF_UPDATE) return false;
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
  const m = { readings: R, cur: R[R.length - 1] || null };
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
  m.S = svcModel(s, today, m);
  m.due = m.S.filter((x) => x.st === 2).length;
  const o = m.S.find((x) => x.key === "oil");
  m.remain = o ? o.remain : null;
  m.color = o ? STC[o.st] : INK;
  m.F = fuelModel(s, today, m); m.C = costModel(s, today, m, m.F);
  return m;
}
const STC = [GRN, AMB, BAD];
const svcItems = (s) => (SVC[PROFILE] || SVC.generic).map((it) => ({ ...it, def: it.km, km: +(s.svcEvery || {})[it.key] || it.km }));
// يحسب حالة كل بند: 0 سليم · 1 قريب · 2 مستحق — مرتبة الأهم أولًا
function svcModel(s, today, m) {
  const out = [], cur = m.cur ? m.cur.km : null, first = m.readings[0];
  if (cur == null) return out;
  for (const it of svcItems(s)) {
    const rec = (s.svc || {})[it.key];
    let lastKm, lastDate = null, unknown = false, every = it.km;
    if (rec && rec.lastKm != null) { lastKm = +rec.lastKm; lastDate = rec.lastDate || null; if (it.km2 && !(s.svcEvery || {})[it.key]) every = it.km2; }
    else if (it.km <= 20000) { lastKm = first.km; lastDate = first.d; unknown = true; } // البنود القصيرة تبدأ من أول قراءة
    else { lastKm = Math.max(0, Math.floor(first.km / it.km) - 1) * it.km; unknown = true; } // الطويلة: آخر موعد من الصفر
    const nextKm = lastKm + every, remain = nextKm - cur;
    let days = null, due = null;
    if (it.mo && lastDate) { due = addMonths(parse(lastDate), it.mo); days = diff(today, due); }
    const fk = remain / every, fd = days == null ? 9 : days / (it.mo * 30.4);
    const st = remain <= 0 || (days != null && days <= 0) ? 2 : fk <= 0.15 || (days != null && days <= 30) ? 1 : 0;
    const vague = unknown && remain <= -5000;
    const byDays = days != null && fd < fk && days <= 90;
    let label;
    if (vague) label = "مستحق · لم يُسجَّل";
    else if (remain <= 0) label = `متأخر ${num(-remain)} كم`;
    else if (days != null && days <= 0) label = `متأخر ${num(-days)} يومًا`;
    else label = byDays ? `بعد ${num(days)} ${dayUnit(days)}` : `بعد ${num(remain)} كم`;
    out.push({ ...it, every, lastKm, lastDate, unknown, rec: !!rec, nextKm, remain, days, due, st, vague, byDays, label, f: Math.min(fk, fd) });
  }
  const B = s.bat12;
  if (B && /^\d{4}-\d{2}/.test(B.installed || "")) {
    const mon = today.getFullYear() * 12 + today.getMonth() - (+B.installed.slice(0, 4) * 12 + +B.installed.slice(5, 7) - 1);
    const yrs = Math.max(0, mon) / 12, tested = B.lastTest && diff(parse(B.lastTest), today) <= 183;
    const st = tested ? 0 : mon >= 60 ? 2 : mon >= 48 ? 1 : 0;
    const age = (Math.round(yrs * 10) / 10).toFixed(1).replace(/\.0$/, "");
    const label = tested ? `فُحصت ${agoText(diff(parse(B.lastTest), today))}` : mon >= 48 ? `عمرها ${age} سنة · افحصها` : `عمرها ${age} سنة`;
    out.push({ key: "bat12", name: "بطارية 12 فولت", short: "بطارية 12V", kind: "عمر", st, label, wl: tested ? label : mon >= 48 ? `${age} سنة · افحصها` : `${age} سنة`, yrs, age, f: tested ? 1 : 1 - mon / 60, hide: mon < 36 && !tested, note: BAT_NOTE[PROFILE] || "" });
  }
  return out.sort((a, b) => b.st - a.st || (a.vague ? 1 : 0) - (b.vague ? 1 : 0) || a.f - b.f);
}
// تسجيل زيارة صيانة لبنود محددة عند القراءة الحالية
function recordSvc(s, keys, today, extra = {}) {
  const M = oilModel(s, today);
  if (!M.cur) return false;
  const valid = svcItems(s).map((x) => x.key);
  keys = [...new Set(keys)].filter((k) => valid.includes(k));
  if (!keys.length) return false;
  s.undo = { kind: "svc", prev: JSON.stringify(s.svc || {}), prevBat: JSON.stringify(s.bat12 || null), logLen: s.log.length, at: Date.now() };
  for (const k of keys) s.svc[k] = { lastKm: M.cur.km, lastDate: iso(today) };
  if (keys.includes("hvfilter") && valid.includes("hvfilterClean")) s.svc.hvfilterClean = { lastKm: M.cur.km, lastDate: iso(today) };
  s.log.push({ d: iso(today), km: M.cur.km, t: "svc", items: keys, place: extra.place || "", cost: extra.cost || "" });
  return true;
}
function batAction(s, what, today) {
  if (!s.bat12) s.bat12 = { installed: null, lastTest: null };
  s.undo = { kind: "svc", prev: JSON.stringify(s.svc || {}), prevBat: JSON.stringify(s.bat12), logLen: s.log.length, at: Date.now() };
  if (what === "test") s.bat12.lastTest = iso(today);
  else { s.bat12 = { installed: iso(today).slice(0, 7), lastTest: null }; const M = oilModel(s, today); s.log.push({ d: iso(today), km: M.cur ? M.cur.km : null, t: "bat12", place: "", cost: "" }); }
}
// ---------------- البنزين والتكلفة ----------------
const money = (n) => (n >= 1000 ? num(n) : n >= 100 ? String(Math.round(n)) : (Math.round(n * 10) / 10).toString());
function fuelModel(s, today, M) {
  const F = (s.fuel || []).filter((f) => f && /^\d{4}-\d{2}-\d{2}$/.test(f.d) && isFinite(f.km) && f.L > 0).sort((a, b) => a.km - b.km || a.d.localeCompare(b.d));
  const seg = []; let lf = -1, L = 0, C = 0;
  F.forEach((f, i) => {
    if (lf >= 0) { L += f.L; C += f.L * (f.price || 0); }
    if (f.full) { if (lf >= 0 && f.km > F[lf].km && L > 0) seg.push({ d: f.d, km: f.km - F[lf].km, L, cost: C, kml: (f.km - F[lf].km) / L }); lf = i; L = 0; C = 0; }
  });
  const R = seg.slice(-5), sk = R.reduce((a, x) => a + x.km, 0), sl = R.reduce((a, x) => a + x.L, 0), sc = R.reduce((a, x) => a + x.cost, 0);
  const m = { F, seg, last: F[F.length - 1] || null, price: priceOf(s, s.fuelType || "91"), type: s.fuelType || "91", tank: +s.tank || 0, ref: REF_KML[PROFILE] || 0 };
  if (sk && sl) { m.kml = sk / sl; m.ckm = sc / sk; m.lastKml = seg[seg.length - 1].kml; }
  if (m.kml && m.tank) m.range = m.kml * m.tank;
  const ym = iso(today).slice(0, 7);
  m.month = F.filter((f) => f.d.slice(0, 7) === ym).reduce((a, f) => a + f.L * (f.price || 0), 0);
  m.monthL = F.filter((f) => f.d.slice(0, 7) === ym).reduce((a, f) => a + f.L, 0);
  if (m.last) m.lastAgo = diff(parse(m.last.d), today);
  return m;
}
const costNum = (v) => { const n = parseFloat(String(v == null ? "" : v).replace(/[^0-9.]/g, "")); return isFinite(n) ? n : 0; };
function costModel(s, today, M, Fm) {
  const months = [];
  for (let i = 5; i >= 0; i--) { const d = new Date(today.getFullYear(), today.getMonth() - i, 1); months.push({ ym: iso(d).slice(0, 7), name: GM[d.getMonth()], fuel: 0, svc: 0 }); }
  let fuel = 0, svc = 0, start = null;
  for (const f of Fm.F) { const c = f.L * (f.price || 0); fuel += c; const mo = months.find((x) => x.ym === f.d.slice(0, 7)); if (mo) mo.fuel += c; if (!start || f.d < start) start = f.d; }
  for (const l of s.log) { const c = costNum(l.cost); if (!c) continue; svc += c; const mo = months.find((x) => x.ym === String(l.d).slice(0, 7)); if (mo) mo.svc += c; if (!start || l.d < start) start = l.d; }
  const R = M.readings, k0 = R.length ? R[0].km : null, k1 = M.cur ? M.cur.km : null;
  const km = k0 != null && k1 != null ? k1 - k0 : 0;
  const total = fuel + svc;
  return { months, fuel, svc, total, km, ckm: km >= 100 && total ? total / km : null, start, max: Math.max(1, ...months.map((x) => x.fuel + x.svc)) };
}
function recordFuel(s, o, today) {
  const t = FUELS[o.type] ? o.type : s.fuelType || "91";
  const km = Math.round(+o.km), price = +o.price || priceOf(s, t);
  let L = +o.L; if (!(L > 0) && +o.amount > 0 && price) L = +o.amount / price;
  if (!(km > 0)) return "اكتب قراءة العداد عند التعبئة";
  if (!(L > 0)) return "اكتب عدد اللترات أو المبلغ";
  if (L > 200) return "عدد اللترات غير منطقي";
  const d = /^\d{4}-\d{2}-\d{2}$/.test(o.d || "") ? o.d : iso(today);
  // العداد يجب أن يتقدّم عن آخر قراءة وآخر تعبئة قبل هذا التاريخ
  const before = [...s.odo.filter((r) => r.d <= d).map((r) => +r.km), ...(s.fuel || []).filter((f) => f.d <= d).map((f) => +f.km)];
  const last = before.length ? Math.max(...before) : 0;
  if (km <= last) return km === last ? `العداد ${num(km)} هو نفس آخر قراءة. اكتب قراءة العداد الآن عند التعبئة.` : `العداد ${num(km)} أقل من آخر قراءة (${num(last)}).`;
  if (last && km - last > 6000) return `الفرق عن آخر قراءة ${num(km - last)} كم، تأكد من الرقم.`;
  s.undo = { kind: "fuel", prevFuel: JSON.stringify(s.fuel || []), prevOdo: JSON.stringify(s.odo), at: Date.now() };
  s.fuel = [...(s.fuel || []), { d, km, L: Math.round(L * 100) / 100, price: Math.round(price * 1000) / 1000, t, full: o.full !== false }];
  if (price) s.fuelPrices = { ...(s.fuelPrices || {}), [t]: Math.round(price * 1000) / 1000 };
  s.fuelType = t;
  s.odo = s.odo.filter((r) => r.d !== d || +r.km > km); if (!s.odo.some((r) => r.d === d)) s.odo.push({ d, km }); // التعبئة تحدّث العداد أيضًا
  return "";
}
const svcName = (k) => k === "bat12" ? "بطارية 12V" : ((SVC[PROFILE] || SVC.generic).find((x) => x.key === k) || { short: k }).short;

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
  else if (/^tab-(docs|maint|fuel|cost)$/.test(id)) s.ui.tab = id.slice(4);
  else if (id === "odostyle") s.car.odoStyle = s.car.odoStyle === "digital" ? "mech" : "digital";
  else if (id.startsWith("renew-")) {
    const key = id.slice(6);
    s.undo = { kind: "doc", key, prev: JSON.stringify(s.docs[key]), at: now };
    doRenew(s, key, today);
  } else if (id === "fine+") s.fines.count = (s.fines.count || 0) + 1;
  else if (id === "fine-") { s.fines.count = Math.max(0, (s.fines.count || 0) - 1); if (!s.fines.count) s.fines.amount = 0; }
  else if (id === "undo" && s.undo) undo(s);
  else if (id === "bat-test") batAction(s, "test", today);
  else if (id.startsWith("svc-")) return recordSvc(s, [id.slice(4)], today);
  else return false;
  return true;
}
function undo(s) {
  const u = s.undo;
  if (!u) return;
  if (u.kind === "doc") s.docs[u.key] = JSON.parse(u.prev);
  if (u.kind === "oil") { s.oil = JSON.parse(u.prev); s.log = s.log.slice(0, u.logLen); }
  if (u.kind === "svc") { s.svc = JSON.parse(u.prev); s.bat12 = JSON.parse(u.prevBat); s.log = s.log.slice(0, u.logLen); }
  if (u.kind === "fuel") { s.fuel = JSON.parse(u.prevFuel); s.odo = JSON.parse(u.prevOdo); }
  s.undo = null;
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
      g.rr(x, (h - 20) / 2, 45, 20, 7, "#FFFFFF", on ? 1 : 0.18);
      g.t(label, x, (h - 20) / 2 + 4, 45, 9.5, { bold: true, color: on ? BAND : "#FFFFFF", align: "center" });
      g.hit(x, 0, 45, h, id);
    };
    const T = [["cost", "التكلفة"], ["fuel", "البنزين"], ["maint", "الصيانة"], ["docs", "الوثائق"]], cur = T.some((t) => t[0] === s.ui.tab) ? s.ui.tab : "docs";
    T.forEach(([k, l], i) => pill(40 + i * 48, l, cur === k, "tab-" + k));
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
function svcRow(g, s, x, y) {
  const c = STC[x.st];
  g.ell(316, y + 5, 7, 7, c);
  g.t(x.name, 140, y, 170, 12, { bold: true });
  const sub = x.key === "bat12" ? (s.bat12 && s.bat12.installed ? `مركّبة ${s.bat12.installed.replace("-", "/")}` : "") : x.rec ? `آخر مرة عند ${num(x.lastKm)} كم` : `كل ${num(x.every)} كم${x.mo ? " أو " + (x.mo % 12 ? x.mo + " شهرًا" : x.mo / 12 === 1 ? "سنة" : x.mo / 12 === 2 ? "سنتين" : x.mo / 12 + " سنوات") : ""}`;
  g.t(sub, 140, y + 17, 170, 9.5, { a: MUT });
  g.t(x.wl || x.label, 44, y + 2, 110, 11, { bold: true, color: c, align: "left" });
  if (x.st >= 1) roundBtn(g, "✓", 12, y + 2, 24, x.key === "bat12" ? "bat-test" : "svc-" + x.key);
}
const nearest = (M) => (M.S || []).find((x) => !x.hide) || null;
function svcHead(g, s, M, y) {
  g.t("الصيانة", 150, y, 174, 10.5, { a: MUT });
  const t = M.due ? `${M.due} ${M.due === 1 ? "بند مستحق" : M.due === 2 ? "بندان مستحقان" : M.due <= 10 ? "بنود مستحقة" : "بندًا مستحقًا"}` : "لا يوجد مستحق";
  g.t(t, 14, y, 160, 10.5, { bold: true, color: M.due ? BAD : GRN, align: "left" });
}
function svcFooter(g, s, M, y) {
  if (undoFor(s, "svc")) btn(g, "تراجع ↶", 14, y, 90, "undo", { color: AMB });
  else btn(g, "سجّل صيانة ✎", 14, y, 100, "edit-svc");
  btn(g, "معلومات السيارة ›", 214, y, 110, "edit-info");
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
function maintPage(g, s, M, y0 = 30, rows = 5) {
  odoBlock(g, s, M, y0 + 4, true);
  SEP(g, y0 + 60);
  if (!M.cur) {
    g.t("جدول الصيانة", 14, y0 + 74, 310, 14, { bold: true });
    g.t("أدخل قراءة العداد الحالية لبدء الحساب", 14, y0 + 96, 310, 11, { a: MUT });
    return;
  }
  svcHead(g, s, M, y0 + 66);
  M.S.filter((x) => !x.hide).slice(0, rows).forEach((x, i) => { if (i) SEP(g, y0 + 84 + i * 40 - 4); svcRow(g, s, x, y0 + 86 + i * 40); });
  svcFooter(g, s, M, y0 + 92 + rows * 40);
}

// شارة نوع البنزين (91 أخضر · 95 أحمر)
function fuelBadge(g, type, x, y, d) {
  const F = fuelOf(type), long = F.big.length > 2;
  g.rr(x, y, d, d, d * 0.2, F.c);
  g.stroke(x + d * 0.07, y + d * 0.07, d * 0.86, d * 0.86, d * 0.15, F.ink, 0.95, Math.max(1, d * 0.035));
  if (F.sub) { g.t(F.big, x, y + d * 0.13, d, d * 0.42, { bold: true, color: F.ink, align: "center" }); g.t(F.sub, x, y + d * 0.6, d, d * 0.17, { bold: true, color: F.ink, align: "center" }); }
  else g.t(F.big, x, y + d * (long ? 0.3 : 0.22), d, d * (long ? 0.26 : 0.4), { bold: true, color: F.ink, align: "center" });
}
const kmlTxt = (v) => (v ? (Math.round(v * 10) / 10).toFixed(1) : "—");
function stat(g, label, val, unit, x, y, w, c = INK) {
  g.t(label, x, y, w, 9.5, { a: MUT, align: "center" });
  g.t(val, x, y + 14, w, 17, { bold: true, color: c, align: "center" });
  g.t(unit, x, y + 35, w, 9, { a: MUT, align: "center" });
}
function bars(g, vals, x, y, w, h, { labels = [], colors = [GRN], hi = -1 } = {}) {
  const n = vals.length, gap = 6, bw = (w - gap * (n - 1)) / n, max = Math.max(...vals.map((v) => (Array.isArray(v) ? v.reduce((a, b) => a + b, 0) : v)), 1e-9);
  vals.forEach((v, i) => {
    const bx = x + w - (i + 1) * bw - i * gap; // من اليمين (الأقدم يمينًا)
    const parts = Array.isArray(v) ? v : [v]; let top = y + h;
    g.rr(bx, y, bw, h, 4, "#FFFFFF", 0.05);
    parts.forEach((pv, j) => { const ph = (pv / max) * h; if (ph > 0.5) { top -= ph; g.rr(bx, top, bw, ph, 3, colors[j % colors.length], i === hi || hi < 0 ? 1 : 0.55); } });
    if (labels[i]) g.t(labels[i], bx - 4, y + h + 3, bw + 8, 8.5, { a: MUT, align: "center" });
  });
}
function fuelPage(g, s, M, Fm, y0 = 30, tall = false) {
  fuelBadge(g, Fm.type, 270, y0 + 10, 54);
  g.t("متوسط الاستهلاك", 120, y0 + 10, 142, 10.5, { a: MUT });
  if (!Fm.kml) {
    g.t("—", 120, y0 + 24, 142, 26, { bold: true });
    g.t(Fm.F.length ? "يظهر بعد تعبئتين كاملتين" : "سجّل أول تعبئة كاملة لبدء الحساب", 14, y0 + 58, 248, 10.5, { a: MUT });
  } else {
    const c = Fm.ref ? (Fm.kml >= Fm.ref * 0.95 ? GRN : Fm.kml >= Fm.ref * 0.8 ? AMB : BAD) : INK;
    g.t(kmlTxt(Fm.kml), 170, y0 + 22, 92, 28, { bold: true, color: c });
    g.t("كم/لتر", 262 - estW(kmlTxt(Fm.kml), 28, true) - 6 - 60, y0 + 36, 60, 10, { a: MUT });
    if (Fm.ref) g.t(`المرجع ${kmlTxt(Fm.ref)} · آخر تعبئة ${kmlTxt(Fm.lastKml)}`, 14, y0 + 58, 248, 10, { a: MUT });
  }
  g.t(`${Fm.price.toFixed(2)} ر.س/لتر`, 14, y0 + 12, 110, 10.5, { bold: true, align: "left" });
  SEP(g, y0 + 78);
  const cw = 310 / 3;
  stat(g, "المدى بالخزان", Fm.range ? num(Fm.range) : "—", "كم", 14 + 2 * cw, y0 + 86, cw);
  stat(g, "تكلفة الكيلو", Fm.ckm ? (Math.round(Fm.ckm * 100) / 100).toFixed(2) : "—", "ر.س", 14 + cw, y0 + 86, cw);
  stat(g, "صرف هذا الشهر", money(Fm.month), `ر.س · ${money(Fm.monthL)} لتر`, 14, y0 + 86, cw);
  SEP(g, y0 + 138);
  const segs = Fm.seg.slice(tall ? -10 : -6);
  const ch = tall ? 200 : 110;
  g.t("كم/لتر لكل تعبئة كاملة", 150, y0 + 144, 174, 9.5, { a: MUT });
  if (segs.length) {
    const vals = segs.map((x) => x.kml), minV = Math.max(0, Math.min(...vals) * 0.8);
    bars(g, vals.map((v) => v - minV), 14, y0 + 160, 310, ch, { labels: segs.map((x) => kmlTxt(x.kml)), colors: [GRN], hi: vals.length - 1 });
  } else g.t("لا توجد بيانات بعد", 14, y0 + 160 + ch / 2 - 8, 310, 10.5, { a: MUT, align: "center" });
  const fy = y0 + 160 + ch + 18;
  const L = Fm.last;
  g.t(L ? `آخر تعبئة ${money(L.L)} لتر · ${money(L.L * (L.price || 0))} ر.س · ${agoText(Fm.lastAgo)}` : "", 120, fy + 5, 204, 9.5, { a: MUT });
  if (undoFor(s, "fuel")) btn(g, "تراجع ↶", 14, fy, 100, "undo", { color: AMB });
  else btn(g, "تعبئة ⛽ ✎", 14, fy, 100, "edit-fuel");
}
function costPage(g, s, M, Fm, Cm, y0 = 30, tall = false) {
  g.t("إجمالي ما سجّلته", 150, y0 + 10, 174, 10.5, { a: MUT });
  g.t(num(Cm.total), 160, y0 + 24, 164, 28, { bold: true });
  g.t("ر.س", 324 - estW(num(Cm.total), 28, true) - 6 - 30, y0 + 38, 30, 10, { a: MUT });
  g.t(Cm.start ? `منذ ${gText(parse(Cm.start))}` : "سجّل تعبئة أو تكلفة صيانة لتبدأ", 120, y0 + 58, 204, 9.5, { a: MUT });
  g.t("تكلفة الكيلو", 14, y0 + 10, 100, 10.5, { a: MUT, align: "left" });
  g.t(Cm.ckm ? (Math.round(Cm.ckm * 100) / 100).toFixed(2) : "—", 14, y0 + 24, 100, 24, { bold: true, color: AMB, align: "left" });
  g.t("ر.س لكل كم", 14, y0 + 52, 100, 9.5, { a: MUT, align: "left" });
  SEP(g, y0 + 76);
  // شريط النسبة
  const tot = Cm.total || 1, fw = 310 * (Cm.fuel / tot);
  g.rr(14, y0 + 86, 310, 10, 5, "#FFFFFF", 0.08);
  if (Cm.total) { g.rr(324 - fw, y0 + 86, fw, 10, 5, GRN); if (Cm.svc) g.rr(14, y0 + 86, 310 - fw, 10, 5, "#60A5FA"); }
  g.ell(316, y0 + 104, 7, 7, GRN); g.t(`البنزين ${num(Cm.fuel)} ر.س`, 150, y0 + 101, 162, 10, {});
  g.ell(128, y0 + 104, 7, 7, "#60A5FA"); g.t(`الصيانة ${num(Cm.svc)} ر.س`, 14, y0 + 101, 110, 10, {});
  SEP(g, y0 + 122);
  g.t("آخر 6 أشهر", 150, y0 + 128, 174, 9.5, { a: MUT });
  const ch = tall ? 220 : 110;
  bars(g, Cm.months.map((x) => [x.fuel, x.svc]), 14, y0 + 146, 310, ch, { labels: Cm.months.map((x) => x.name), colors: [GRN, "#60A5FA"] });
  const fy = y0 + 146 + ch + 18;
  g.t(Cm.km ? `مشيت ${num(Cm.km)} كم منذ أول قراءة` : "", 120, fy + 5, 204, 9.5, { a: MUT });
  btn(g, "تعبئة ⛽ ✎", 14, fy, 100, "edit-fuel");
}
const VIEW_NAMES = { docs: "الوثائق", maint: "الصيانة", fuel: "البنزين", cost: "التكلفة" };
const VIEWS = { "وثائق": "docs", "الوثائق": "docs", docs: "docs", "صيانة": "maint", "الصيانة": "maint", maint: "maint", service: "maint", "بنزين": "fuel", "البنزين": "fuel", fuel: "fuel", "تكلفة": "cost", "التكلفة": "cost", cost: "cost" };
const viewOf = (p) => VIEWS[String(p || "").trim().toLowerCase()] || "";
function page(g, s, D, M, v, tall) {
  if (v === "maint") maintPage(g, s, M, 30, tall ? 10 : 5);
  else if (v === "fuel") fuelPage(g, s, M, M.F, 30, tall);
  else if (v === "cost") costPage(g, s, M, M.F, M.C, 30, tall);
  else docsPage(g, s, D);
}
function drawLarge(s, D, M, view) {
  const g = canvas(338, 354); g.bg();
  if (view) { band(g, s, { info: VIEW_NAMES[view] }); page(g, s, D, M, view, false); }
  else { band(g, s, { tabs: true }); page(g, s, D, M, s.ui.tab, false); }
  return g;
}
function drawXL(s, D, M, view) {
  const g = canvas(338, 547); g.bg();
  if (view && view !== "docs") { band(g, s, { info: VIEW_NAMES[view] }); page(g, s, D, M, view, true); return g; }
  band(g, s, { info: [s.car.name, ((s.car.sub || "").match(/\d{4}/) || [""])[0]].filter(Boolean).join(" · ") });
  docsPage(g, s, D);
  SEP(g, 338);
  odoBlock(g, s, M, 346, true);
  SEP(g, 402);
  if (M.cur) {
    svcHead(g, s, M, 410);
    M.S.filter((x) => !x.hide).slice(0, 2).forEach((x, i) => { if (i) SEP(g, 428 + i * 40 - 4); svcRow(g, s, x, 430 + i * 40); });
    svcFooter(g, s, M, 514);
  }
  return g;
}
// ---- المتوسط والصغير حسب العرض ----
function mediumView(s, M, view) {
  const g = canvas(338, 158); g.bg();
  band(g, s, { h: 28, fs: 11.5, info: VIEW_NAMES[view] });
  if (view === "maint") {
    if (!M.cur) { g.t("أدخل قراءة العداد لبدء الحساب", 14, 70, 310, 11, { a: MUT, align: "center" }); g.hit(0, 28, 338, 130, "edit-odo"); return g; }
    M.S.filter((x) => !x.hide).slice(0, 3).forEach((x, i) => { if (i) SEP(g, 34 + i * 40 - 4); svcRow(g, s, x, 36 + i * 40); });
    return g;
  }
  const F = M.F;
  if (view === "fuel") {
    fuelBadge(g, F.type, 270, 40, 52);
    g.t("متوسط الاستهلاك", 120, 38, 142, 10, { a: MUT });
    g.t(kmlTxt(F.kml), 170, 50, 92, 26, { bold: true, color: F.kml && F.ref ? (F.kml >= F.ref * 0.95 ? GRN : F.kml >= F.ref * 0.8 ? AMB : BAD) : INK });
    g.t("كم/لتر", 262 - estW(kmlTxt(F.kml), 26, true) - 6 - 60, 63, 60, 10, { a: MUT });
    g.t(F.kml ? (F.ref ? `المرجع ${kmlTxt(F.ref)}` : "") : "يظهر بعد تعبئتين كاملتين", 120, 82, 142, 9.5, { a: MUT });
    btn(g, "تعبئة ⛽ ✎", 14, 40, 96, "edit-fuel");
    g.t(`${F.price.toFixed(2)} ر.س/لتر`, 14, 68, 96, 9.5, { a: MUT, align: "center" });
    SEP(g, 100);
    const cw = 310 / 3;
    stat(g, "المدى", F.range ? num(F.range) : "—", "كم", 14 + 2 * cw, 106, cw);
    stat(g, "الكيلو", F.ckm ? (Math.round(F.ckm * 100) / 100).toFixed(2) : "—", "ر.س", 14 + cw, 106, cw);
    stat(g, "هذا الشهر", money(F.month), "ر.س", 14, 106, cw);
    return g;
  }
  const C = M.C; // cost
  g.t("إجمالي ما سجّلته", 150, 36, 174, 10, { a: MUT });
  g.t(num(C.total), 150, 50, 174, 24, { bold: true });
  g.t(C.ckm ? `${(Math.round(C.ckm * 100) / 100).toFixed(2)} ر.س لكل كم` : "تكلفة الكيلو تظهر لاحقًا", 150, 82, 174, 10.5, { bold: true, color: AMB });
  g.t(`بنزين ${num(C.fuel)} · صيانة ${num(C.svc)}`, 150, 100, 174, 9.5, { a: MUT });
  bars(g, C.months.map((x) => [x.fuel, x.svc]), 14, 40, 124, 92, { labels: C.months.map((x) => x.name.slice(0, 3)), colors: [GRN, "#60A5FA"] });
  return g;
}
function smallView(s, M, view) {
  const g = canvas(158, 158); g.bg();
  band(g, s, { h: 26, fs: 11 });
  if (view === "maint") {
    const n1 = nearest(M);
    if (!n1) { g.t("أدخل قراءة العداد", 13, 60, 132, 11, { a: MUT }); return g; }
    g.t(M.due ? String(M.due) : "✓", 13, 32, 132, 34, { bold: true, color: M.due ? BAD : GRN });
    g.t(M.due ? (M.due === 1 ? "بند مستحق" : "بنود مستحقة") : "لا يوجد مستحق", 13, 74, 132, 11, { bold: true });
    g.t(n1.short, 13, 96, 132, 11, { bold: true, color: STC[n1.st] });
    g.t(n1.label, 13, 112, 132, 9.5, { a: MUT });
    return g;
  }
  if (view === "fuel") {
    const F = M.F;
    fuelBadge(g, F.type, 13, 34, 34);
    g.t(kmlTxt(F.kml), 52, 32, 93, 30, { bold: true, color: F.kml && F.ref ? (F.kml >= F.ref * 0.95 ? GRN : F.kml >= F.ref * 0.8 ? AMB : BAD) : INK });
    g.t("كم/لتر", 52, 66, 93, 10, { a: MUT });
    g.t(`هذا الشهر ${money(F.month)} ر.س`, 13, 92, 132, 10.5, { bold: true });
    g.t(F.range ? `المدى ${num(F.range)} كم` : "", 13, 108, 132, 9.5, { a: MUT });
    btn(g, "تعبئة ⛽", 13, 126, 132, "edit-fuel");
    return g;
  }
  const C = M.C;
  g.t(C.ckm ? (Math.round(C.ckm * 100) / 100).toFixed(2) : "—", 13, 32, 132, 30, { bold: true, color: AMB });
  g.t("ر.س لكل كم", 13, 66, 132, 10, { a: MUT });
  g.t(`${num(C.total)} ر.س`, 13, 92, 132, 12, { bold: true });
  g.t(C.start ? `منذ ${gText(parse(C.start))}` : "", 13, 110, 132, 9.5, { a: MUT });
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
  const n1 = nearest(M);
  if (!n1) row("#888888", "الصيانة", "—", "", INK);
  else if (n1.key === "bat12") row(STC[n1.st], n1.short, n1.age, "سنة", STC[n1.st]);
  else if (n1.vague) row(STC[n1.st], n1.short, "مستحق", "", STC[n1.st]);
  else if (n1.byDays && n1.days > 0) row(STC[n1.st], n1.short, num(n1.days), "يوم", STC[n1.st]);
  else row(STC[n1.st], n1.short, n1.remain >= 0 ? num(n1.remain) : "−" + num(-n1.remain), "كم", STC[n1.st]);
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
  const n1 = nearest(M);
  if (n1) g.t(`${n1.short} ${n1.label.replace(" · افحصها", "")}`, 13, 92, 132, 10, { bold: true, color: n1.st ? STC[n1.st] : INK, a: n1.st ? 1 : MUT });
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
    (() => { const n1 = nearest(M); return n1 ? `${n1.short} ${n1.label}` : ""; })(),
  ];
}
function build(family, s, today, view = "") {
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
  const v = viewOf(view), alt = v && v !== "docs";
  const g = fam === "small" ? (alt ? smallView(s, M, v) : drawSmall(s, D, M)) : fam === "medium" ? (alt ? mediumView(s, M, v) : drawMedium(s, D, M)) : fam === "large" ? drawLarge(s, D, M, v) : drawXL(s, D, M, v); // أي مقاس آخر (extraLarge…) هو الأكبر
  w.backgroundImage = g.c.getImage();
  overlay(w, g, base);
  globalThis.__lastG = g;
  return w;
}

// ---------------- ملخص سطح المكتب (Rainmeter يقرأه من iCloud) ----------------
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(",");
function deskSummary(s, today) {
  const D = docs(s, today), M = oilModel(s, today), F = M.F, C = M.C;
  const dl = D.map((d) => d.missing ? { n: d.name, v: "—", u: "", c: "136,136,136" } : { n: d.name, v: d.days >= 0 ? num(d.days) : "منتهٍ", u: d.days >= 0 ? "يوم" : "", c: rgb(col(d.days)), p: Math.round((1 - d.frac) * 100) / 100 });
  const fines = s.fines.count || 0;
  const sv = (M.S || []).filter((x) => !x.hide).slice(0, 5).map((x) => ({ n: x.name, l: x.wl || x.label, c: rgb(STC[x.st]) }));
  const AD = "٠١٢٣٤٥٦٧٨٩", c = s.car;
  const kmlC = F.kml && F.ref ? (F.kml >= F.ref * 0.95 ? GRN : F.kml >= F.ref * 0.8 ? AMB : BAD) : INK;
  return {
    v: 1, name: s.car.name || "", year: ((s.car.sub || "").match(/\d{4}/) || [""])[0], band: rgb(s.car.band || RED),
    sub: c.sub || "", plate: { ar: c.plateAr || "", num: c.plateNum || "", numAr: String(c.plateNum || "").replace(/\d/g, (x) => AD[x]), en: String(c.plateEn || "").split("").join(" ") },
    odo: M.cur ? num(M.cur.km) : "—", odoAgo: M.cur ? agoText(M.ago) : "",
    docs: dl, fines: fines ? `${fines} ${fines === 1 ? "مخالفة" : "مخالفات"}` : "لا مخالفات", finesC: rgb(fines ? BAD : GRN),
    due: M.due || 0, svc: sv,
    fuel: { type: fuelOf(F.type).big, typeS: fuelOf(F.type).sub, typeC: rgb(fuelOf(F.type).c), typeInk: rgb(fuelOf(F.type).ink), kml: kmlTxt(F.kml), kmlC: rgb(kmlC), ref: F.ref ? kmlTxt(F.ref) : "", month: money(F.month), ckm: F.ckm ? (Math.round(F.ckm * 100) / 100).toFixed(2) : "—", range: F.range ? num(F.range) : "—", price: F.price ? F.price.toFixed(2) : "", note: F.kml ? `آخر تعبئة ${kmlTxt(F.lastKml)} كم/لتر` : F.F.length ? "يظهر بعد التعبئة الكاملة القادمة" : "سجّل أول تعبئة كاملة" },
    cost: { total: num(C.total), ckm: C.ckm ? (Math.round(C.ckm * 100) / 100).toFixed(2) : "—" },
  };
}
function writeDesk(s, today) {
  try {
    const p = FM.joinPath(FM.documentsDirectory(), "my-car-desk.json");
    const body = deskSummary(s, today), txt = JSON.stringify(body);
    let old = ""; try { if (FM.fileExists(p)) old = FM.readString(p); } catch (e) {}
    const strip = (t) => t.replace(/"updated":"[^"]*",?/, "");
    if (strip(old) === txt) return;
    FM.writeString(p, JSON.stringify({ updated: new Date().toISOString(), ...body }));
  } catch (e) {}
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
    const pend = (await Notification.allPending()).filter((n) => n.threadIdentifier === THREAD && !n.identifier.startsWith("mycar-oil") && !n.identifier.startsWith("mycar-svc")).map((n) => n.identifier);
    if (pend.length) await Notification.removePending(pend);
    for (const p of plan) {
      const n = new Notification(); n.identifier = "mycar-" + p.id; n.threadIdentifier = THREAD; n.title = p.title; n.body = p.body; n.sound = "default";
      n.setTriggerDate(new Date(p.at));
      n.openURL = "scriptable:///run/" + encodeURIComponent(Script.name()) + "?open=1&edit=" + (p.url || "1");
      await n.schedule();
    }
    Keychain.set(KEY, sig);
  }
  // الصيانة: إشعار واحد عند دخول بند حالة «قريب» أو «مستحق» (مرة لكل دورة)
  let changed = false;
  const seen = s.svcNotified || [];
  const fresh = (M.S || []).filter((x) => x.st >= 1 && !x.hide).map((x) => ({ x, id: `${x.key}-${x.key === "bat12" ? (s.bat12.installed || "") + (s.bat12.lastTest || "") : x.lastKm}-${x.st}` })).filter((o) => !seen.includes(o.id));
  if (fresh.length) {
    s.svcNotified = [...seen, ...fresh.map((o) => o.id)].slice(-80); changed = true;
    const n = new Notification(); n.identifier = "mycar-svc-" + now; n.threadIdentifier = THREAD; n.sound = "default";
    n.title = "سيارتي · الصيانة";
    n.body = fresh.length === 1 ? `${fresh[0].x.name}: ${fresh[0].x.label}` : `${fresh.length} بنود تحتاج انتباهك: ${fresh.slice(0, 4).map((o) => o.x.short).join("، ")}${fresh.length > 4 ? "…" : ""}`;
    n.openURL = "scriptable:///run/" + encodeURIComponent(Script.name()) + "?open=1&edit=svc";
    n.setTriggerDate(new Date(now + 3000)); await n.schedule();
  }
  if (changed) save(s);
}

// ---------------- شاشة «بيانات سيارتي» ----------------
// يعزل المقاطع اللاتينية والأرقام حتى لا ينقلب ترتيبها داخل النص العربي
const bd = (x) => esc(x).replace(/[0-9A-Za-z][0-9A-Za-z .,\/×\-–:()+]*[0-9A-Za-z)]|[0-9A-Za-z]/g, (m) => `<bdi>${m}</bdi>`);
function esc(x) { return String(x == null ? "" : x).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }
function editorHTML(s, focus, msg) {
  const D = s.docs, today = iso(new Date()), M = oilModel(s, day0(new Date()));
  const hasCar = !!img("car"), hasLogo = !!img("logo");
  const R = [...s.odo].sort((a, b) => b.d.localeCompare(a.d));
  const f = (label, id, val, type = "date", extra = "") => `<label><span>${label}</span><input id="${id}" type="${type}" value="${esc(val)}" ${type === "number" && !extra.includes("inputmode") ? 'inputmode="numeric"' : ""} ${extra}></label>`;
  const sel = (label, id, val, opts) => `<label><span>${label}</span><select id="${id}">${opts.map((o) => `<option ${String(o[0]) === String(val) ? "selected" : ""} value="${esc(o[0])}">${esc(o[1])}</option>`).join("")}</select></label>`;
  const yrs = (n) => Array.from({ length: n }, (_, i) => [i + 1, `${i + 1} ${i ? (i + 1 <= 10 && i + 1 >= 3 ? "سنوات" : "سنتان") : "سنة"}`]);
  const logName = (l) => l.t === "oil" ? "تغيير زيت" : l.t === "bat12" ? "بطارية 12V جديدة" : l.t === "svc" ? (l.items || []).map(svcName).join("، ") || "صيانة" : "صيانة";
  const logRows = s.log.map((l, i) => `<div class="lg" data-i="${i}"><div class="lh"><b>${esc(logName(l))}</b> <span>${esc(l.d)} · ${l.km != null ? Number(l.km).toLocaleString("en-US") + " كم" : ""}</span><a href="#" onclick="this.closest('.lg').remove();return false">حذف</a></div>
    <div class="row2"><input class="lp" placeholder="المكان" value="${esc(l.place)}"><input class="lc" placeholder="التكلفة" inputmode="decimal" value="${esc(l.cost)}"></div>
    <input class="ld" type="hidden" value="${esc(l.d)}"><input class="lk" type="hidden" value="${esc(l.km)}"><input class="lt" type="hidden" value="${esc(l.t)}"><input class="li" type="hidden" value="${esc(JSON.stringify(l.items || []))}"></div>`).join("");
  const stTxt = ["سليم", "قريب", "مستحق"];
  const svcRows = M.S.filter((x) => x.key !== "bat12").map((x) => {
    const r = (s.svc || {})[x.key] || {};
    return `<div class="si st${x.st}"><label class="ck"><input type="checkbox" class="sk" value="${x.key}" ${x.st === 2 ? "checked" : ""}><span><b>${esc(x.name)}</b><small>${bd(x.label)}${x.rec ? bd(` · آخر مرة ${num(x.lastKm)} كم`) : x.unknown && !x.vague ? " · لم يُسجَّل" : ""}</small></span><i>${stTxt[x.st]}</i></label>
<details><summary>${bd(`${x.kind} كل ${num(x.every)} كم${x.mo ? ` أو ${x.mo} شهرًا` : ""}${x.part ? ` · ${x.part}` : ""}`)}</summary>${x.note ? `<div class="nt">${bd(x.note)}</div>` : ""}
<div class="row3"><input class="sK" data-k="${x.key}" placeholder="آخر مرة عند (كم)" inputmode="numeric" value="${esc(r.lastKm ?? "")}"><input class="sD" data-k="${x.key}" type="date" value="${esc(r.lastDate || "")}"></div>
<div class="row3"><span>التكرار كل (كم)</span><input class="sE" data-k="${x.key}" data-def="${x.def}" inputmode="numeric" value="${x.km}"></div></details></div>`;
  }).join("");
  const B = M.S.find((x) => x.key === "bat12");
  const batBox = `<div class="si st${B ? B.st : 0}"><div class="ck"><span><b>بطارية 12 فولت</b><small>${B ? esc(B.label) : "أدخل شهر التركيب لمتابعة عمرها"}</small></span>${B ? `<i>${stTxt[B.st]}</i>` : ""}</div>
${f("شهر التركيب", "bI", (s.bat12 && s.bat12.installed) || "", "month")}
${B && B.note ? `<div class="nt" style="margin:0 14px 8px">${bd(B.note)}</div>` : ""}
${B ? `<div class="row2" style="padding:0 14px 12px"><a class="b2" href="car://bat/test">فحصتها اليوم ✓</a><a class="b2" href="car://bat/new">ركّبت بطارية جديدة</a></div>` : ""}</div>`;
  const FU = M.F, fRows = FU.F.slice(-8).reverse().map((x) => { const i = (s.fuel || []).indexOf(x); return `<div class="od"><span>${esc(x.d)} · ${fuelOf(x.t || "91").name}${x.full ? "" : " · جزئية"}</span><b>${money(x.L)} لتر · ${money(x.L * (x.price || 0))} ر.س</b><a href="car://fueldel/${i}">حذف</a></div>`; }).join("");
  const info = INFO[PROFILE];
  const infoHTML = info ? info.map((sec) => `<h3>${esc(sec.t)}</h3><div class="g">${sec.rows ? sec.rows.map(([a, b]) => `<div class="ir"><span>${esc(a)}</span><b>${bd(b)}</b></div>`).join("") : sec.parts.map(([a, b]) => `<div class="ir"><span>${esc(a)}</span><b dir="ltr">${esc(b)}</b><a class="cp" href="car://copy/${encodeURIComponent(b)}">نسخ</a></div>`).join("")}</div>`).join("")
    : `<div class="g"><textarea id="info" rows="8" placeholder="نوع الزيت، مقاس الإطارات، ضغط الهواء، أرقام القطع…">${esc(s.info || "")}</textarea></div>`;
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
.si{border-bottom:1px solid rgba(255,255,255,.06)}.si:last-child{border-bottom:0}
.ck{display:flex;align-items:center;gap:10px;padding:10px 14px}.ck input{width:22px;height:22px;accent-color:${s.car.band || RED}}.ck span{flex:1}.ck b{font-size:15px}.ck small{display:block;font-size:12px;opacity:.65;margin-top:2px}
.ck i{font-style:normal;font-size:12px;font-weight:700;border-radius:8px;padding:3px 8px;background:rgba(74,222,128,.15);color:${GRN}}.st1 .ck i{background:rgba(245,184,75,.15);color:${AMB}}.st2 .ck i{background:rgba(255,90,95,.15);color:${BAD}}
.st1 .ck small{color:${AMB};opacity:1}.st2 .ck small{color:${BAD};opacity:1}
details{padding:0 14px 10px 14px}summary{font-size:12.5px;opacity:.6;padding:0 32px 4px 0}.nt{font-size:12.5px;opacity:.7;margin:4px 0}
.row3{display:flex;gap:8px;align-items:center;margin-top:6px}.row3 input{flex:1;width:auto}.row3 span{flex:1;font-size:13px;opacity:.7}
.rec{padding:12px 14px}.go2{display:block;text-align:center;background:${s.car.band || RED};color:#fff;border-radius:12px;padding:12px;margin-top:10px;font-weight:700;font-size:15px}
.b2{flex:1;text-align:center;background:rgba(255,255,255,.1);color:#fff;border-radius:10px;padding:9px;font-size:13.5px}
h2{font-size:18px;margin:28px 18px 0}.ir{display:flex;gap:10px;align-items:center;padding:10px 14px;border-bottom:1px solid rgba(255,255,255,.06);font-size:14px}.ir:last-child{border-bottom:0}.ir span{flex:0 0 38%;opacity:.6}.ir b{flex:1;font-weight:600}.cp{color:#60A5FA;font-size:13px}
textarea{width:100%;background:transparent;color:#fff;border:0;padding:12px 14px;font:15px/1.6 -apple-system,system-ui}
.ver{text-align:center;font-size:12px;opacity:.45;margin:18px 0 30px}.ver a{color:inherit}
</style></head><body><div class="hd">بيانات سيارتي<small>${esc([s.car.name, s.car.sub].filter(Boolean).join(" · "))}</small></div>
${msg && !["svc", "info", "fuel"].includes(focus) ? `<div class="msg">${esc(msg)}</div>` : ""}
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
<h3 id="fuel">البنزين${FU.kml ? ` · ${kmlTxt(FU.kml)} كم/لتر` : ""}</h3>${msg && focus === "fuel" ? `<div class="msg">${esc(msg)}</div>` : ""}
<div class="g">
${f("التاريخ", "fD", today)}
${f("العداد عند التعبئة", "fK", "", "text", `inputmode="numeric" autocomplete="off" oninput="this.dataset.own=this.value?'1':''"${M.cur ? ` placeholder="آخر قراءة ${num(M.cur.km)}"` : ""}`)}
${sel("نوع الوقود", "fT", s.fuelType || "91", Object.entries(FUELS).map(([k, v]) => [k, v.name + (k === "91" ? " (أخضر)" : k === "95" ? " (أحمر)" : "")]))}
${f("سعر اللتر (ر.س)", "fP", priceOf(s, s.fuelType || "91") || "", "text", 'inputmode="decimal" autocomplete="off" oninput="fcalc(\'L\')"')}
${f("اللترات", "fL", "", "text", 'inputmode="decimal" autocomplete="off" oninput="fcalc(\'L\')"')}
${f("أو المبلغ (ر.س)", "fA2", "", "text", 'inputmode="decimal" autocomplete="off" oninput="fcalc(\'A\')"')}
<label><span>تعبئة كاملة للخزان</span><input id="fF" type="checkbox" checked style="width:24px;height:24px;accent-color:${s.car.band || RED}"></label>
<div style="padding:4px 14px 12px"><a href="#" class="go2" onclick="return fuel()">سجّلت التعبئة</a></div></div>
<div class="note">العداد يكفي إدخاله مرة واحدة: إذا حرّكت عداد المسافة أعلى الصفحة تمتلئ خانة «العداد عند التعبئة» تلقائيًا. كل تعبئة تحتفظ بسعرها وقتها، فتغيير السعر لاحقًا لا يغيّر الحسابات القديمة. الاستهلاك يُحسب بين تعبئتين كاملتين. التعبئة تحدّث العداد أيضًا.</div>
${undoFor(s, "fuel") ? `<a class="add" href="car://undo">تراجع عن آخر تعبئة ↶</a>` : ""}
${fRows ? `<div class="note">آخر التعبئات</div><div class="g">${fRows}</div>` : ""}
<div class="g" style="margin-top:10px">${f("سعة الخزان (لتر)", "fTank", s.tank || "", "number")}</div>
<h3 id="svc">الصيانة${M.due ? ` · ${M.due} مستحق` : ""}</h3>${msg && focus === "svc" ? `<div class="msg">${esc(msg)}</div>` : ""}
${M.cur ? `<div class="g">${svcRows}</div>
<div class="note">حدّد ما تم في الزيارة ثم اضغط «سجّلت الصيانة». لتصحيح بند سبق تغييره افتح تفاصيله وأدخل العداد عند آخر مرة ثم «حفظ».</div>
<div class="g rec"><div class="row2"><input id="rP" placeholder="المكان (اختياري)"><input id="rC" placeholder="التكلفة (اختياري)" inputmode="decimal"></div>
<a href="#" class="go2" onclick="return rec()">سجّلت الصيانة المحددة اليوم عند ${num(M.cur.km)} كم</a></div>
${undoFor(s, "svc") ? `<a class="add" href="car://undo">تراجع عن آخر تسجيل ↶</a>` : ""}` : `<div class="note">أدخل قراءة العداد أولًا ليبدأ حساب الصيانة.</div>`}
<h3>بطارية 12 فولت</h3><div class="g">${batBox}</div>
<h3>الوثائق</h3><div class="g">${f("انتهاء الاستمارة", "istE", D.istimara.end)}${sel("مدة تجديد الاستمارة", "istY", D.istimara.years, yrs(3))}
${f("انتهاء التأمين", "insE", D.insurance.end)}${f("شركة التأمين", "insC", D.insurance.company, "text")}${sel("نوع التغطية", "insV", D.insurance.cover, [["طرف ثالث", "طرف ثالث"], ["شامل", "شامل"]])}
${f("تاريخ آخر فحص دوري", "inspL", D.inspection.last)}${sel("صلاحية الفحص", "inspM", D.inspection.months, [[12, "سنة"], [24, "سنتان"], [36, "3 سنوات"]])}
${f("انتهاء رخصة القيادة", "licE", D.license.end)}${sel("مدة تجديد الرخصة", "licY", D.license.years, yrs(10))}</div>
<h3>المخالفات</h3><div class="g">${f("عدد غير المسددة", "fN", s.fines.count, "number")}${f("المبلغ الإجمالي (ر.س)", "fA", s.fines.amount || "", "number")}</div>
<h3>سجل الصيانة</h3><div class="g" id="log">${logRows || '<div class="note" style="padding:10px 4px">يُضاف تلقائيًا عند تسجيل صيانة</div>'}</div>
<a href="#" class="add" onclick="addLog();return false">+ إضافة سجل صيانة</a>
<h2 id="info-h">معلومات السيارة</h2>${msg && focus === "info" ? `<div class="msg">${esc(msg)}</div>` : ""}${infoHTML}
<a class="add" href="car://open/recalls">فحص الاستدعاءات (recalls.sa) ↗</a>
<h3>السيارة</h3><div class="g">${f("الاسم", "cN", s.car.name, "text")}${f("الوصف", "cS", s.car.sub, "text")}${f("حروف اللوحة (بالعربي)", "pA", s.car.plateAr, "text", 'oninput="autoEn()"')}${f("أرقام اللوحة (1–4)", "pN", s.car.plateNum, "text", 'inputmode="numeric" maxlength="4" oninput="this.value=this.value.replace(/[^0-9]/g,\'\').slice(0,4)"')}${f("الحروف بالإنجليزي (تلقائي)", "pE", s.car.plateEn || plateEnFrom(s.car.plateAr), "text")}${sel("شكل اللوحة", "pS", s.car.plateStyle || "long", [["long", "طولية"], ["short", "قصيرة (مربعة)"]])}
<label><span>لون الشريط</span><input id="cB" type="color" value="${esc(s.car.band || "#EB0A1E")}" style="width:70px;height:36px;padding:2px"></label>
<label><span>لون رسم السيارة<br><small style="opacity:.55">يُستخدم إن لم تختر صورة</small></span><input id="cP" type="color" value="${esc(s.car.paint || "#A9BDD0")}" style="width:70px;height:36px;padding:2px"></label></div>
<h3>صورة السيارة والشعار</h3><div class="g">
<div class="pk"><span>صورة السيارة<small>${hasCar ? "✓ محفوظة" : "رسم عام حاليًا"}</small></span><a class="b" href="#" onclick="return pick('car','files')">من الملفات</a><a class="b" href="#" onclick="return pick('car','photos')">من الصور</a>${hasCar ? `<a href="#" onclick="return pick('car','remove')">إزالة</a>` : ""}</div>
<div class="pk"><span>الشعار<small>${hasLogo ? "✓ محفوظ" : "أيقونة سيارة حاليًا"}</small></span><a class="b" href="#" onclick="return pick('logo','files')">من الملفات</a><a class="b" href="#" onclick="return pick('logo','photos')">من الصور</a>${hasLogo ? `<a href="#" onclick="return pick('logo','remove')">إزالة</a>` : ""}</div></div>
<div class="note">الأفضل صورة مفرّغة (PNG): اضغط مطولًا على السيارة في تطبيق الصور، ثم «مشاركة» ← «حفظ في الملفات». احفظ بياناتك أولًا قبل اختيار الصور.</div>
<div class="sv"><button onclick="go()">حفظ</button></div>
<div class="ver">سيارتي ${VERSION} · ${SELF_UPDATE ? `<a href="car://check">التحقق من التحديثات</a>` : "يُحدَّث تلقائيًا من GitHub عبر المزامنة"}</div>
<script>
const $=id=>document.getElementById(id);
const PL=${JSON.stringify(PL)};function autoEn(){$('pE').value=[...$('pA').value.replace(/[\\sـ]/g,'')].map(c=>PL[c]||'').reverse().join('')}
const PREV=${R.length ? R[0].km : "null"};let ODO=${R.length ? R[0].km : 0},TOUCH=false,MODE='${s.car.odoStyle === "digital" ? "digital" : "mech"}';
const fmt=n=>Number(n).toLocaleString('en-US');
function setOdo(n,touch){ODO=Math.max(0,Math.min(9999999,Math.round(n)||0));if(touch)TOUCH=true;$('odoKm').value=TOUCH&&ODO!==PREV?ODO:'';const fk=$('fK');if(fk&&TOUCH&&fk.dataset.own!=='1')fk.value=ODO!==PREV?ODO:'';$('lcdv').textContent=fmt(ODO);
 $('diff').innerHTML=!TOUCH?(PREV!=null?'القراءة الحالية '+fmt(PREV)+' كم · غيّرها لإضافة قراءة جديدة':'أدخل قراءة العداد'):(PREV!=null?'القراءة السابقة '+fmt(PREV)+' · الفرق <b>'+(ODO-PREV>=0?'+':'')+fmt(ODO-PREV)+' كم</b>':'القراءة الجديدة <b>'+fmt(ODO)+' كم</b>')}
function drumsFrom(n){const d=String(n).padStart(6,'0').slice(-6);for(let i=0;i<6;i++){const e=$('dr'+i);e.dataset.lock=1;e.scrollTop=(10+ +d[i])*50;setTimeout(()=>e.dataset.lock=0,80)}}
function readDrums(){let v='';for(let i=0;i<6;i++){const e=$('dr'+i);v+=Math.round(e.scrollTop/50)%10}return +v}
function bump(i,d){const e=$('dr'+i);e.scrollTop=(10+((Math.round(e.scrollTop/50)%10)+d+10)%10)*50;setOdo(readDrums(),true);return false}
for(let i=0;i<6;i++){const e=$('dr'+i);let t;e.addEventListener('scroll',()=>{clearTimeout(t);t=setTimeout(()=>{if(e.dataset.lock==1)return;const k=Math.round(e.scrollTop/50)%10;if(e.scrollTop<250||e.scrollTop>1150){e.dataset.lock=1;e.scrollTop=(10+k)*50;setTimeout(()=>e.dataset.lock=0,60)}setOdo(readDrums(),true)},120)})}
let TYPED='';function key(k){if(k==='C'){TYPED='';setOdo(0,true)}else if(k==='⌫'){TYPED=String(TOUCH?ODO:'').slice(0,-1);setOdo(+TYPED||0,true)}else{TYPED=(TOUCH?String(ODO):'')+k;if(TYPED.length>7)return false;setOdo(+TYPED,true)}return false}
function mode(m){MODE=m;$('mech').style.display=m==='mech'?'':'none';$('digital').style.display=m==='digital'?'':'none';$('swM').className=m==='mech'?'on':'';$('swD').className=m==='digital'?'on':'';if(m==='mech')drumsFrom(ODO);return false}
mode(MODE);setOdo(ODO,false);
// يقبل الأرقام العربية (٠-٩) والفارسية والفاصلة العشرية العربية أو الإنجليزية
function N(v){v=String(v==null?'':v).replace(/[٠-٩]/g,d=>d.charCodeAt(0)-1632).replace(/[۰-۹]/g,d=>d.charCodeAt(0)-1776).replace(/[٫,،]/g,'.').replace(/[٬\\s]/g,'').replace(/[^0-9.]/g,'');const p=v.split('.');if(p.length>2)v=p.shift()+'.'+p.join('');return v===''?NaN:Number(v)}
function fcalc(w){const p=N($('fP').value)||0;if(!p)return;if(w==='L'&&$('fL').value)$('fA2').value=(N($('fL').value)*p).toFixed(2);else if(w==='A'&&$('fA2').value)$('fL').value=(N($('fA2').value)/p).toFixed(2)}
const PRICES=${JSON.stringify(s.fuelPrices || {})};$('fT').addEventListener('change',()=>{const p=PRICES[$('fT').value];$('fP').value=p||'';fcalc('L')});
function fuel(){location.href='car://fuel/'+encodeURIComponent(JSON.stringify({type:$('fT').value,d:$('fD').value,km:($('fK').value?N($('fK').value.replace(/[,،٫٬.]/g,'')):(TOUCH&&ODO!==PREV?ODO:NaN)),price:N($('fP').value),L:N($('fL').value),amount:N($('fA2').value),full:$('fF').checked}));return false}
function rec(){const k=[...document.querySelectorAll('.sk:checked')].map(e=>e.value);if(!k.length){alert('حدّد بندًا واحدًا على الأقل');return false}location.href='car://svc/'+encodeURIComponent(JSON.stringify({keys:k,place:$('rP').value,cost:$('rC').value}));return false}
function pick(w,src){location.href='car://pick/'+w+'/'+src;return false}
function addLog(){const d=document.createElement('div');d.className='lg';d.innerHTML='<div class="lh"><b>صيانة جديدة</b><span></span><a href="#" onclick="this.closest(\\'.lg\\').remove();return false">حذف</a></div><div class="row2"><input class="ld2" type="date" value="${today}"><input class="lk2" placeholder="العداد" inputmode="numeric"></div><div class="row2" style="margin-top:6px"><input class="lp" placeholder="المكان"><input class="lc" placeholder="التكلفة" inputmode="decimal"></div><input class="lt" type="hidden" value="other">';$('log').appendChild(d)}
function go(){const n=v=>{const x=N(v);return isNaN(x)?null:x};
const o={odoKm:n($('odoKm').value),odoD:$('odoD').value,odo:[...document.querySelectorAll('.od')].map(e=>({d:e.dataset.d,km:+e.dataset.k})),
svc:Object.fromEntries([...document.querySelectorAll('.sK')].map(e=>{const k=e.dataset.k,q=c=>document.querySelector(c+'[data-k="'+k+'"]');return[k,{lastKm:n(e.value),lastDate:q('.sD').value||null,every:n(q('.sE').value),def:+q('.sE').dataset.def}]})),
bat:$('bI')?$('bI').value:null,info:$('info')?$('info').value:null,fuelType:$('fT').value,tank:n($('fTank').value),fuelPrice:n($('fP').value),
docs:{istimara:{end:$('istE').value,years:+$('istY').value},insurance:{end:$('insE').value,years:1,company:$('insC').value,cover:$('insV').value},inspection:{last:$('inspL').value,months:+$('inspM').value},license:{end:$('licE').value,years:+$('licY').value}},
fines:{count:n($('fN').value)||0,amount:n($('fA').value)||0},
log:[...document.querySelectorAll('.lg')].map(e=>{const q=c=>e.querySelector(c);return{d:(q('.ld')||q('.ld2')).value,km:n((q('.lk')||q('.lk2')).value),t:q('.lt').value,items:q('.li')?JSON.parse(q('.li').value||'[]'):[],place:q('.lp').value,cost:q('.lc').value}}),
car:{name:$('cN').value,sub:$('cS').value,plateAr:$('pA').value,plateNum:$('pN').value,plateEn:$('pE').value,plateStyle:$('pS').value,band:$('cB').value,paint:$('cP').value,odoStyle:MODE}};
location.href='car://save/'+encodeURIComponent(JSON.stringify(o))}
${focus === "odo" ? "window.scrollTo(0,0)" : ["svc", "info", "fuel"].includes(focus) ? `setTimeout(()=>$('${focus === "info" ? "info-h" : focus}').scrollIntoView(),50)` : ""}
</script></body></html>`;
}
function applyEdit(s, o) {
  const ok = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d || "");
  s.odo = (o.odo || []).filter((r) => ok(r.d) && isFinite(r.km));
  const lastKm = s.odo.length ? Math.max(...s.odo.map((r) => +r.km)) : null;
  if (o.odoKm != null && o.odoKm > 0 && o.odoKm !== lastKm) { s.odo = s.odo.filter((r) => r.d !== (ok(o.odoD) ? o.odoD : iso(new Date()))); s.odo.push({ d: ok(o.odoD) ? o.odoD : iso(new Date()), km: o.odoKm }); }
  for (const [k, v] of Object.entries(o.svc || {})) {
    if (v.lastKm != null && v.lastKm >= 0) s.svc[k] = { lastKm: v.lastKm, lastDate: ok(v.lastDate) ? v.lastDate : null };
    else delete s.svc[k];
    if (v.every && v.every !== v.def) s.svcEvery[k] = v.every; else delete s.svcEvery[k];
  }
  if (o.bat != null) { if (/^\d{4}-\d{2}$/.test(o.bat)) { if (!s.bat12 || s.bat12.installed !== o.bat) s.bat12 = { installed: o.bat, lastTest: null }; } else if (o.bat === "") s.bat12 = { installed: null, lastTest: null }; }
  if (o.info != null) s.info = String(o.info).slice(0, 4000);
  if (FUELS[o.fuelType]) s.fuelType = o.fuelType;
  if (o.tank != null) s.tank = Math.max(0, Math.min(200, o.tank)) || s.tank;
  if (o.fuelPrice > 0 && o.fuelPrice < 20) s.fuelPrices = { ...(s.fuelPrices || {}), [s.fuelType || "91"]: o.fuelPrice };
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
    const today = day0(new Date()), re = (m) => wv.loadHTML(editorHTML(s, "svc", m));
    if (u.startsWith("car://svc/")) {
      try { const o = JSON.parse(decodeURIComponent(u.slice(10))); if (recordSvc(s, o.keys || [], today, o)) { save(s); re(`✓ سُجّلت: ${o.keys.map(svcName).join("، ")}`); } else re("تعذر التسجيل: أدخل قراءة العداد أولًا"); }
      catch (e) { re("تعذر التسجيل: " + e); }
      return false;
    }
    if (u.startsWith("car://fuel/")) {
      const fe = (m) => wv.loadHTML(editorHTML(s, "fuel", m));
      try { const err = recordFuel(s, JSON.parse(decodeURIComponent(u.slice(11))), today); if (err) fe(err); else { save(s); const F = fuelModel(s, today, oilModel(s, today)); fe(`✓ سُجّلت التعبئة${F.lastKml && F.seg.length && F.seg[F.seg.length - 1].d === F.last.d ? ` · ${kmlTxt(F.lastKml)} كم/لتر` : ""}`); } }
      catch (e) { fe("تعذر التسجيل: " + e); }
      return false;
    }
    if (u.startsWith("car://fueldel/")) { const i = +u.slice(14); if (s.fuel && s.fuel[i]) { s.undo = { kind: "fuel", prevFuel: JSON.stringify(s.fuel), prevOdo: JSON.stringify(s.odo), at: Date.now() }; s.fuel.splice(i, 1); save(s); } wv.loadHTML(editorHTML(s, "fuel", "✓ حُذفت التعبئة")); return false; }
    if (u === "car://undo") { undo(s); save(s); re("✓ تم التراجع"); return false; }
    if (u.startsWith("car://bat/")) { batAction(s, u.endsWith("test") ? "test" : "new", today); save(s); re(u.endsWith("test") ? "✓ سُجّل فحص البطارية · لن تُذكَّر 6 أشهر" : "✓ سُجّلت بطارية جديدة"); return false; }
    if (u.startsWith("car://copy/")) { const t = decodeURIComponent(u.slice(11)); Pasteboard.copy(t); wv.loadHTML(editorHTML(s, "info", `✓ نُسخ ${t}`)); return false; }
    if (u === "car://open/recalls") { Safari.open("https://recalls.sa/"); return false; }
    if (!u.startsWith("car://save/")) return true;
    try { applyEdit(s, JSON.parse(decodeURIComponent(u.slice(11)))); save(s); wv.loadHTML(editorHTML(s, "", "✓ تم الحفظ · سيتحدث الويدجت خلال لحظات")); }
    catch (e) { wv.loadHTML(editorHTML(s, "", "تعذر الحفظ: " + e)); }
    return false;
  };
  await wv.loadHTML(editorHTML(s, focus, ""));
  await wv.present(true);
  writeDesk(s, day0(new Date()));
  try { await notify(s, day0(new Date())); } catch (e) {}
}

// ---------------- التشغيل ----------------
if (typeof config !== "undefined") {
  const today = day0(new Date()), s = await load();
  await preload();
  const id = args.widgetAction && args.widgetAction.id;
  if (id && handle(s, id, today)) save(s);
  if (!id && await checkUpdate(s, false)) save(s);
  writeDesk(s, today);
  if (config.runsInWidget) {
    Script.setWidget(build(config.widgetFamily, s, today, args.widgetParameter));
    try { await notify(s, today); } catch (e) {}
  } else if (!id) {
    const q = args.queryParameters || {};
    if (q.preview) { const w = build(q.preview, s, today, q.view || ""); await (q.preview === "small" ? w.presentSmall() : q.preview === "medium" ? w.presentMedium() : q.preview === "extraLarge" ? w.presentExtraLarge() : w.presentLarge()); }
    else await editor(s, ["odo", "svc", "info", "fuel"].includes(q.edit) ? q.edit : "");
  }
  Script.complete();
}
if (typeof module !== "undefined") module.exports = { deskSummary, recordFuel, fuelModel, costModel, DEF, docs, oilModel, svcModel, recordSvc, batAction, undo, migrate, handle, build, editorHTML, applyEdit, day0, iso };
