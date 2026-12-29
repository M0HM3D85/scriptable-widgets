// ===================== الإعدادات الافتراضية =====================
const VERSION = "1.0.0"
const DEF = {
  v: 1,
  loc: null, // {lat, lng, at, name}
  set: {
    method: "uq", asr: "std", short: false,
    iqama: { fajr: 25, dhuhr: 20, asr: 20, maghrib: 10, isha: 20, jumuah: 30 },
    pray: 10, window: 30,
    notify: { am: true, pm: true, prayer: true, sleep: true },
    amAfter: 15, pmAfter: 15, sleepAt: "", // "23:00" أو فارغ = مع وضع النوم فقط
    tasbeeh: { t: 0, n: 33 },
  },
  prog: {}, log: {}, manual: null, tasbeeh: { c: 0, day: "" }, notifAt: 0, notifSig: "", lastDone: null,
}
const METHODS = {
  uq: { name: "أم القرى", fajr: 18.5, isha: { min: 90 } },
  mwl: { name: "رابطة العالم الإسلامي", fajr: 18, isha: { deg: 17 } },
  egypt: { name: "الهيئة المصرية العامة للمساحة", fajr: 19.5, isha: { deg: 17.5 } },
  karachi: { name: "جامعة العلوم الإسلامية بكراتشي", fajr: 18, isha: { deg: 18 } },
  isna: { name: "أمريكا الشمالية (ISNA)", fajr: 15, isha: { deg: 15 } },
}
const PRAYERS = { fajr: "الفجر", dhuhr: "الظهر", asr: "العصر", maghrib: "المغرب", isha: "العشاء" }
const SEC = {
  wake: { name: "أذكار الاستيقاظ", icon: "sunrise", },
  am: { name: "أذكار الصباح", icon: "sun.max" },
  pm: { name: "أذكار المساء", icon: "sunset" },
  prayer: { name: "أذكار بعد الصلاة", icon: "moon.stars" },
  sleep: { name: "أذكار النوم", icon: "bed.double" },
  tasbeeh: { name: "السبحة", icon: "circle.dotted" },
}
const TASBEEH = ["سبحان الله", "الحمد لله", "الله أكبر", "لا إله إلا الله", "سبحان الله وبحمده", "أستغفر الله وأتوب إليه", "لا حول ولا قوة إلا بالله", "اللهم صلِّ وسلِّم على نبينا محمدٍ"]
const CITIES = [["مكة المكرمة", 21.42, 39.83], ["المدينة المنورة", 24.47, 39.61], ["الرياض", 24.71, 46.68], ["جدة", 21.49, 39.19], ["الدمام", 26.43, 50.1], ["أبها", 18.22, 42.5], ["تبوك", 28.38, 36.57], ["الكويت", 29.38, 47.99], ["الدوحة", 25.29, 51.53], ["دبي", 25.2, 55.27], ["مسقط", 23.59, 58.41], ["القاهرة", 30.04, 31.24]]

// ===================== ألوان الأقسام =====================
const PAL = {
  am: ["#FBF2E2", "#2A2012", "#3B2A0B", "#F6E8CC", "#B06F12", "#E9B24E"],
  pm: ["#ECEBFA", "#1B1938", "#25225A", "#E7E5FB", "#5A4FC4", "#A79FF2"],
  prayer: ["#E2F3EB", "#0E2921", "#0B3B2E", "#D5F1E4", "#11805F", "#4EC79E"],
  sleep: ["#E6EAF3", "#111726", "#1A2438", "#DCE3F1", "#3D5A8E", "#8EA8D8"],
  wake: ["#FCEEE6", "#291611", "#4A1F10", "#F8DFD3", "#B9502A", "#EF9068"],
  tasbeeh: ["#F2F2F0", "#1C1C1E", "#1E1E1E", "#F2F2F2", "#5F6B63", "#AEBDB3"],
}
const col = (sec, i) => Color.dynamic(new Color(PAL[sec][i * 2]), new Color(PAL[sec][i * 2 + 1]))
const C = (sec) => ({ bg: col(sec, 0), fg: col(sec, 1), ac: col(sec, 2), soft: Color.dynamic(new Color(PAL[sec][4], 0.16), new Color(PAL[sec][5], 0.22)), sub: Color.dynamic(new Color(PAL[sec][2], 0.72), new Color(PAL[sec][3], 0.7)) })

// ===================== التخزين =====================
const fm = FileManager.local()
const dir = fm.joinPath(fm.libraryDirectory(), "azkar")
if (!fm.fileExists(dir)) fm.createDirectory(dir, true)
const FILE = fm.joinPath(dir, "state.json")
function merge(a, b) { const o = { ...a }; for (const k of Object.keys(b || {})) o[k] = a[k] && typeof a[k] === "object" && !Array.isArray(a[k]) && b[k] && typeof b[k] === "object" ? merge(a[k], b[k]) : b[k]; return o }
function load() { try { return merge(JSON.parse(JSON.stringify(DEF)), fm.fileExists(FILE) ? JSON.parse(fm.readString(FILE)) : {}) } catch (e) { return JSON.parse(JSON.stringify(DEF)) } }
function save(s) {
  const keep = Object.keys(s.prog).sort().slice(-40); s.prog = Object.fromEntries(keep.map((k) => [k, s.prog[k]]))
  const days = Object.keys(s.log).sort().slice(-60); s.log = Object.fromEntries(days.map((k) => [k, s.log[k]]))
  fm.writeString(FILE, JSON.stringify(s))
}

// ===================== مواقيت الصلاة =====================
const rad = (d) => (d * Math.PI) / 180, deg = (r) => (r * 180) / Math.PI
const fixA = (a) => ((a % 360) + 360) % 360, fixH = (h) => ((h % 24) + 24) % 24
function sun(jd) {
  const D = jd - 2451545, g = fixA(357.529 + 0.98560028 * D), q = fixA(280.459 + 0.98564736 * D)
  const L = fixA(q + 1.915 * Math.sin(rad(g)) + 0.02 * Math.sin(rad(2 * g))), e = 23.439 - 0.00000036 * D
  const RA = fixH(deg(Math.atan2(Math.cos(rad(e)) * Math.sin(rad(L)), Math.cos(rad(L)))) / 15)
  return { decl: deg(Math.asin(Math.sin(rad(e)) * Math.sin(rad(L)))), eqt: q / 15 - RA }
}
function prayerTimes(date, lat, lng, set) {
  const y = date.getFullYear(), m = date.getMonth() + 1, d = date.getDate()
  const tz = -new Date(y, m - 1, d, 12).getTimezoneOffset() / 60
  const Y = m <= 2 ? y - 1 : y, M = m <= 2 ? m + 12 : m, A = Math.floor(Y / 100), B = 2 - A + Math.floor(A / 4)
  const jd0 = Math.floor(365.25 * (Y + 4716)) + Math.floor(30.6001 * (M + 1)) + d + B - 1524.5 - lng / (15 * 24)
  const mid = (t) => fixH(12 - sun(jd0 + t).eqt)
  const angle = (a, t, ccw) => { const s = sun(jd0 + t), x = (-Math.sin(rad(a)) - Math.sin(rad(s.decl)) * Math.sin(rad(lat))) / (Math.cos(rad(s.decl)) * Math.cos(rad(lat))); const T = deg(Math.acos(Math.max(-1, Math.min(1, x)))) / 15; return mid(t) + (ccw ? -T : T) }
  const asrT = (f, t) => { const s = sun(jd0 + t); return angle(-deg(Math.atan(1 / (f + Math.tan(rad(Math.abs(lat - s.decl)))))), t) }
  const M0 = METHODS[set.method] || METHODS.uq
  let t = { fajr: 5, sunrise: 6, dhuhr: 12, asr: 13, maghrib: 18, isha: 18 }
  for (let k = 0; k < 2; k++) {
    const p = Object.fromEntries(Object.entries(t).map(([a, b]) => [a, b / 24]))
    t = { fajr: angle(M0.fajr, p.fajr, true), sunrise: angle(0.833, p.sunrise, true), dhuhr: mid(p.dhuhr), asr: asrT(set.asr === "hanafi" ? 2 : 1, p.asr), maghrib: angle(0.833, p.maghrib), isha: M0.isha.deg ? angle(M0.isha.deg, p.isha) : 0 }
  }
  const adj = (h) => h + tz - lng / 15
  for (const k of Object.keys(t)) t[k] = adj(t[k])
  if (!M0.isha.deg) t.isha = t.maghrib + (isRamadan(date) ? 120 : M0.isha.min) / 60
  const base = new Date(y, m - 1, d).getTime()
  return Object.fromEntries(Object.entries(t).map(([k, h]) => [k, new Date(base + (k === "sunrise" ? Math.floor(h * 60) : Math.ceil(h * 60)) * 60000)]))
}
function isRamadan(d) { try { return new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { month: "numeric" }).format(d) === "9" } catch (e) { return false } }
const dayKey = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0")
const addD = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
const hm = (d) => { const f = new DateFormatter(); f.locale = "ar"; f.dateFormat = "h:mm a"; return f.string(d) }

// ===================== تحديد القسم حسب الوقت =====================
function prayerStart(s, t, k, day) { const off = k === "dhuhr" && day.getDay() === 5 ? s.set.iqama.jumuah : s.set.iqama[k]; return new Date(t[k].getTime() + (off + s.set.pray) * 60000) }
function context(s, now) {
  if (!s.loc) return { sec: "tasbeeh", key: "tasbeeh", needLoc: true }
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const T = prayerTimes(today, s.loc.lat, s.loc.lng, s.set), Ty = prayerTimes(addD(today, -1), s.loc.lat, s.loc.lng, s.set)
  const dk = dayKey(today), yk = dayKey(addD(today, -1))
  const done = (key) => s.prog[key] && s.prog[key].done
  // بعد الصلاة: من نهاية الصلاة تقريبًا ولمدة النافذة
  for (const k of Object.keys(PRAYERS)) {
    const st = prayerStart(s, T, k, today), en = new Date(st.getTime() + s.set.window * 60000)
    const key = "prayer:" + dk + ":" + k
    if (now >= st && now < en && (!done(key) || (s.lastDone && s.lastDone.key === key && now.getTime() - s.lastDone.at < 20 * 60000))) return { sec: "prayer", key, prayer: k, T, until: en }
  }
  if (s.manual && s.manual.until > now.getTime() && !done(s.manual.key)) return { ...s.manual, T, manual: true }
  const fall = () => s.lastDone && now.getTime() - s.lastDone.at < 20 * 60000 && s.prog[s.lastDone.key] && s.prog[s.lastDone.key].done ? { sec: s.lastDone.sec, key: s.lastDone.key, prayer: s.lastDone.prayer, T, until: s.lastDone.at + 20 * 60000 } : { sec: "tasbeeh", key: "tasbeeh", T }
  if (now < T.fajr) {
    const sk = "sleep:" + yk
    if (now.getHours() < 2 && !done(sk)) return { sec: "sleep", key: sk, T }
    if (!done("wake:" + dk)) return { sec: "wake", key: "wake:" + dk, T }
    return fall()
  }
  if (now < T.dhuhr) {
    if (now < T.sunrise && !done("wake:" + dk) && !s.prog["am:" + dk]) return { sec: "wake", key: "wake:" + dk, T }
    if (!done("am:" + dk)) return { sec: "am", key: "am:" + dk, T, late: now >= T.sunrise }
    return fall()
  }
  if (now >= T.asr && now < T.isha && !done("pm:" + dk)) return { sec: "pm", key: "pm:" + dk, T, late: now >= T.maghrib }
  if (now >= T.isha && !done("sleep:" + dk)) return { sec: "sleep", key: "sleep:" + dk, T }
  return fall()
}

// ===================== قوائم الأذكار =====================
function items(s, ctx) {
  if (ctx.sec === "am" || ctx.sec === "pm") return AZKAR.ampm.filter((x) => (!x.only || x.only === ctx.sec) && (!s.set.short || x.s)).map((x) => ({ ...x, t: ctx.sec === "pm" && x.p ? x.p : x.a }))
  if (ctx.sec === "prayer") return AZKAR.prayer.filter((x) => !x.pr || x.pr.includes(ctx.prayer)).map((x) => ({ ...x, t: x.a }))
  if (ctx.sec === "wake" || ctx.sec === "sleep") return AZKAR[ctx.sec].map((x) => ({ ...x, t: x.a }))
  const T = s.set.tasbeeh; return [{ t: TASBEEH[T.t] || TASBEEH[0], n: T.n || 0, free: true }]
}
// صفحات القرآن: السجدة ثم الملك، أو خواتيم آل عمران
function qPages(q, budget) {
  const parts = q === "sajda_mulk" ? [QURAN.sajda, QURAN.mulk] : [QURAN.imran]
  const pages = []
  for (const p of parts) {
    let cur = [], len = 0, from = p.from || 1
    p.v.forEach((v, i) => {
      const n = (p.from || 1) + i, txt = v + " ﴿" + n + "﴾"
      if (cur.length && len + txt.length > budget) { pages.push({ name: p.name, a: from, b: n - 1, t: cur.join(" ") }); cur = []; len = 0; from = n }
      cur.push(txt); len += txt.length
    })
    if (cur.length) pages.push({ name: p.name, a: from, b: (p.from || 1) + p.v.length - 1, t: cur.join(" ") })
  }
  return pages
}
const PAGE_BUDGET = 400
function getProg(s, ctx) { if (ctx.sec === "tasbeeh") { const d = dayKey(new Date()); if (s.tasbeeh.day !== d) s.tasbeeh = { c: 0, day: d, total: 0 }; return s.tasbeeh } if (!s.prog[ctx.key]) s.prog[ctx.key] = { i: 0, c: 0, done: false }; return s.prog[ctx.key] }
function markLog(s, ctx) {
  const d = (ctx.key.split(":")[1]) || dayKey(new Date())
  const L = s.log[d] || (s.log[d] = {})
  if (ctx.sec === "prayer") { L.prayer = L.prayer || {}; L.prayer[ctx.prayer] = 1 } else L[ctx.sec] = 1
}
// ===================== العمليات =====================
function act(s, ctx, id) {
  if (!id) return
  if (id.startsWith("sec:")) { const sec = id.slice(4); setManual(s, sec, ctx); return }
  const L = items(s, ctx), P = getProg(s, ctx)
  if (ctx.sec === "tasbeeh") {
    if (id === "tap") { P.c++; P.total = (P.total || 0) + 1; if (s.set.tasbeeh.n && P.c >= s.set.tasbeeh.n) { P.c = 0; P.rounds = (P.rounds || 0) + 1 } }
    if (id === "reset") { P.c = 0; P.rounds = 0 }
    if (id === "prev" && P.c > 0) P.c--
    if (id === "next") { s.set.tasbeeh.t = (s.set.tasbeeh.t + 1) % TASBEEH.length; P.c = 0; P.rounds = 0 }
    return
  }
  if (id === "reset") { s.prog[ctx.key] = { i: 0, c: 0, done: false }; return }
  if (P.done) return
  const it = L[P.i]
  const adv = () => { P.i++; P.c = 0; P.pg = 0; if (P.i >= L.length) { P.done = true; P.i = L.length - 1; markLog(s, ctx); s.lastDone = { sec: ctx.sec, key: ctx.key, prayer: ctx.prayer, at: Date.now() }; if (s.manual && s.manual.key === ctx.key) s.manual = null } }
  if (id === "tap") { if (it.q) { const n = qPages(it.q, PAGE_BUDGET).length; P.pg = (P.pg || 0) + 1; if (P.pg >= n) adv() } else { P.c++; if (P.c >= it.n) adv() } }
  if (id === "next" || id === "once" || id === "qdone") adv()
  if (id === "prev") { if (P.c > 0 || P.pg > 0) { P.c = 0; P.pg = 0 } else if (P.i > 0) { P.i--; P.c = 0; P.pg = 0 } }
}
function setManual(s, sec, ctx) {
  const now = new Date(), dk = dayKey(now)
  let key = sec + ":" + dk, extra = {}
  if (sec === "tasbeeh") key = "tasbeeh"
  if (sec === "prayer") { const T = ctx.T || (s.loc && prayerTimes(now, s.loc.lat, s.loc.lng, s.set)); let pk = "fajr"; if (T) for (const k of Object.keys(PRAYERS)) if (now >= T[k]) pk = k; key = "prayer:" + dk + ":" + pk; extra.prayer = pk }
  if (sec === "sleep" && now.getHours() < 4) key = "sleep:" + dayKey(addD(now, -1))
  s.manual = { sec, key, until: now.getTime() + 2 * 3600e3, ...extra }
}

// ===================== التنبيهات =====================
async function schedule(s, force) {
  if (!s.loc) return
  const sig = JSON.stringify([s.loc.lat, s.loc.lng, s.set.notify, s.set.iqama, s.set.pray, s.set.amAfter, s.set.pmAfter, s.set.sleepAt, s.set.method, s.set.asr])
  if (!force && sig === s.notifSig && Date.now() - s.notifAt < 6 * 3600e3) return
  try {
    const pend = await Notification.allPending()
    const mine = pend.filter((n) => (n.identifier || "").startsWith("azkar-")).map((n) => n.identifier)
    if (mine.length) await Notification.removePending(mine)
    const now = new Date(), N = s.set.notify, list = []
    for (let d = 0; d < 2; d++) {
      const day = addD(now, d), T = prayerTimes(day, s.loc.lat, s.loc.lng, s.set), dk = dayKey(day)
      if (N.prayer) for (const k of Object.keys(PRAYERS)) list.push(["prayer-" + k, prayerStart(s, T, k, day), "أذكار بعد صلاة " + (k === "dhuhr" && day.getDay() === 5 ? "الجمعة" : PRAYERS[k]), "أستغفر الله، أستغفر الله، أستغفر الله…", dk])
      if (N.am) list.push(["am", new Date(prayerStart(s, T, "fajr", day).getTime() + s.set.amAfter * 60000), "أذكار الصباح", "دخل وقت أذكار الصباح", dk])
      if (N.pm) list.push(["pm", new Date(prayerStart(s, T, "asr", day).getTime() + s.set.pmAfter * 60000), "أذكار المساء", "دخل وقت أذكار المساء", dk])
      if (N.sleep && /^\d{1,2}:\d{2}$/.test(s.set.sleepAt)) { const [h, m] = s.set.sleepAt.split(":").map(Number); let t = new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m); if (h < 12) t = addD(t, 1), t.setHours(h, m); list.push(["sleep", t, "أذكار النوم", "قبل أن تنام: أذكار النوم", dk]) }
    }
    for (const [k, t, title, body, dk] of list) {
      if (t <= now) continue
      const n = new Notification(); n.identifier = "azkar-" + k + "-" + dk; n.title = title; n.body = body; n.threadIdentifier = "azkar"; n.scriptName = Script.name(); n.setTriggerDate(t); await n.schedule()
    }
    s.notifSig = sig; s.notifAt = Date.now()
  } catch (e) { }
}

// ===================== الموقع =====================
async function locate(s, interactive) {
  try {
    Location.setAccuracyToThreeKilometers()
    const L = await Location.current()
    const lat = Math.round(L.latitude * 100) / 100, lng = Math.round(L.longitude * 100) / 100
    let name = s.loc && Math.abs(s.loc.lat - lat) < 0.05 && Math.abs(s.loc.lng - lng) < 0.05 ? s.loc.name : ""
    if (!name) { try { const g = await Location.reverseGeocode(lat, lng, "ar"); name = (g && g[0] && (g[0].locality || g[0].administrativeArea)) || "" } catch (e) { } }
    s.loc = { lat, lng, at: Date.now(), name, auto: true }
    return true
  } catch (e) {
    if (interactive && !s.loc) return await pickCity(s)
    return false
  }
}
async function pickCity(s) {
  const a = new Alert(); a.title = "اختر مدينتك"; a.message = "لم نتمكن من معرفة موقعك. اختر أقرب مدينة لحساب مواقيت الصلاة، ويمكنك تغييرها من الإعدادات."
  CITIES.forEach((c) => a.addAction(c[0])); a.addCancelAction("إلغاء")
  const i = await a.presentSheet(); if (i < 0) return false
  s.loc = { lat: CITIES[i][1], lng: CITIES[i][2], at: Date.now(), name: CITIES[i][0], auto: false }; return true
}

// ===================== الويدجت =====================
function txt(p, t, size, color, weight, opts = {}) {
  const x = p.addText(String(t)); x.font = weight === "bold" ? Font.boldSystemFont(size) : weight === "medium" ? Font.mediumSystemFont(size) : Font.systemFont(size)
  x.textColor = color; if (opts.lines != null) x.lineLimit = opts.lines; x.minimumScaleFactor = opts.min || 0.75
  if (opts.right) x.rightAlignText(); if (opts.center) x.centerAlignText(); return x
}
function row(p, sp = 6) { const r = p.addStack(); r.layoutHorizontally(); r.centerAlignContent(); r.spacing = sp; return r }
function colm(p, sp = 0) { const r = p.addStack(); r.layoutVertically(); r.spacing = sp; return r }
function sym(p, name, size, color) { const sf = SFSymbol.named(name) || SFSymbol.named("circle"); sf.applyFont(Font.mediumSystemFont(size)); const im = p.addImage(sf.image); im.imageSize = new Size(size, size); im.tintColor = color; return im }
function btn(p, id, label, o) {
  const b = row(p, 4); b.setPadding(o.pad ?? 6, o.padH ?? 10, o.pad ?? 6, o.padH ?? 10); b.cornerRadius = o.r ?? 14; b.backgroundColor = o.bg
  if (o.size) b.size = o.size
  if (o.sym) sym(b, o.sym, o.symSize || 13, o.fg)
  if (o.text) txt(b, o.text, o.fs || 12, o.fg, "medium", { lines: 1, min: 0.6 })
  b.setAction(label, { id }); return b
}
const fmt = (n) => String(n)
const fsz = (t, a) => { const n = String(t).length; return n < 40 ? a[0] : n < 110 ? a[1] : n < 220 ? a[2] : a[3] }
function render(s, ctx, fam) {
  const sec = ctx.sec, c = C(sec), w = new ListWidget(); w.backgroundColor = c.bg
  const P = ctx.needLoc ? { i: 0, c: 0 } : getProg(s, ctx), L = items(s, ctx)
  const it = L[Math.min(P.i || 0, L.length - 1)], done = !!P.done
  const title = sec === "prayer" ? "بعد صلاة " + (ctx.prayer === "dhuhr" && new Date().getDay() === 5 ? "الجمعة" : PRAYERS[ctx.prayer]) : SEC[sec].name
  const pos = sec === "tasbeeh" ? "" : Math.min((P.i || 0) + 1, L.length) + "/" + L.length
  const isQ = it && it.q
  const pages = isQ ? qPages(it.q, PAGE_BUDGET) : null
  const need = it ? (isQ ? pages.length : it.n) : 0, got = isQ ? (P.pg || 0) : P.c || 0
  w.refreshAfterDate = nextRefresh(s, ctx)

  // ---------- شاشة القفل ----------
  if (fam === "accessoryInline") { txt(w, done ? "✓ " + title : title + " " + (it.free ? got : got + "/" + need), 12, Color.white(), "medium"); return w }
  if (fam === "accessoryCircular") {
    const g = w.addProgress ? w.addProgress(need ? (got / need) * 100 : 0, { style: "circular", thickness: 5, progressColor: Color.white(), trackColor: new Color("#FFFFFF", 0.25) }) : w.addStack()
    g.layoutVertically(); g.centerAlignContent(); txt(g, done ? "✓" : fmt(got), 15, Color.white(), "bold", { center: true }); if (!done && need) txt(g, "/" + need, 8, Color.white(), "", { center: true })
    if (g.setAction) g.setAction("عدّ مرة", { id: "tap" }); return w
  }
  if (fam === "accessoryRectangular") {
    const top = row(w, 4); txt(top, done ? "✓ تمّت" : (it.free ? got : got + "/" + need), 11, Color.white(), "bold"); top.addSpacer(); txt(top, title, 11, Color.white(), "medium", { lines: 1 })
    txt(w, done ? "اكتمل الورد، تقبّل الله" : isQ ? "سورة " + pages[P.pg || 0].name : it.t, 12, Color.white(), "", { lines: 2, min: 0.6, right: true })
    return w
  }
  w.setPadding(fam === "small" ? 12 : 14, 14, fam === "small" ? 12 : 14, 14)

  // ---------- الرأس ----------
  const head = row(w, 6)
  if (pos && fam !== "small") txt(head, pos, 11, c.sub, "medium", { lines: 1 })
  if (ctx.late && fam !== "small") txt(head, "· متأخر", 10, c.sub, "", { lines: 1 })
  head.addSpacer()
  txt(head, title, fam === "small" ? 12 : 13, c.ac, "bold", { lines: 1, min: 0.7 })
  sym(head, SEC[sec].icon, fam === "small" ? 12 : 13, c.ac)
  if (fam !== "small" && sec !== "tasbeeh" && L.length > 1) { w.addSpacer(5); bar(w, done ? 1 : ((P.i || 0) + (need ? got / need : 0)) / L.length, sec, fam === "large" ? 4 : 3) }

  if (ctx.needLoc) { w.addSpacer(); txt(w, "افتح السكربت مرة واحدة لتحديد موقعك وحساب مواقيت الصلاة", 13, c.fg, "medium", { right: true, lines: 3 }); w.addSpacer(); return w }
  if (done) return renderDone(w, s, ctx, fam, c, title)

  const text = isQ ? pages[P.pg || 0].t : it.t
  const note = isQ ? "سورة " + pages[P.pg || 0].name + " · الآيات " + pages[P.pg || 0].a + "–" + pages[P.pg || 0].b : it.note || ""

  if (fam === "small") {
    w.addSpacer(6)
    txt(w, isQ ? (it.q === "sajda_mulk" ? "سورة السجدة والملك" : "خواتيم آل عمران") : text, isQ ? 14 : fsz(text, [17, 14, 13, 13]), c.fg, "medium", { lines: 4, min: 0.55, right: true })
    w.addSpacer()
    const b = row(w, 6)
    if (isQ) { b.addSpacer(); btn(b, "qdone", "تمت القراءة", { text: "تمت ✓", bg: c.ac, fg: c.bg, fs: 13, pad: 7, padH: 16 }); b.addSpacer(); return w }
    btn(b, "prev", "رجوع", { sym: "arrow.uturn.backward", bg: c.soft, fg: c.ac, pad: 7, padH: 7, r: 15, size: new Size(30, 30) })
    b.addSpacer()
    tapButton(b, it, got, need, c, 46)
    return w
  }
  if (fam === "medium") {
    w.addSpacer(6)
    return mediumLayout(w, it, isQ, text, note, got, need, c)
  }
  // large
  w.addSpacer(isQ || text.length > 200 ? 8 : null)
  const tl = isQ ? 9 : 8
  const r1 = row(w, 0); r1.addSpacer(); txt(r1, text, isQ ? 17 : fsz(text, [22, 19, 17, 15]), c.fg, "medium", { lines: tl, min: 0.55, right: true })
  if (note || it.f) { w.addSpacer(4); const r2 = row(w, 0); r2.addSpacer(); txt(r2, note || it.f, 10, c.sub, "", { lines: 2, min: 0.7, right: true }) }
  w.addSpacer()
  const ctr = row(w, 8)
  btn(ctr, "prev", "رجوع", { sym: "arrow.uturn.backward", bg: c.soft, fg: c.ac, size: new Size(36, 36), r: 18, pad: 9, padH: 9 })
  ctr.addSpacer()
  if (isQ) btn(ctr, "tap", "الصفحة التالية", { text: (P.pg || 0) + 1 < pages.length ? "التالي ‹" : "تمت ✓", bg: c.ac, fg: c.bg, fs: 15, pad: 10, padH: 26, r: 20 })
  else tapButton(ctr, it, got, need, c, 58)
  ctr.addSpacer()
  if (it.once) btn(ctr, "once", "اكتفيت بمرة", { text: "مرة", bg: c.soft, fg: c.ac, size: new Size(36, 36), r: 18, pad: 6, padH: 6, fs: 11 })
  else btn(ctr, "next", "تخطي", { sym: "forward.end", bg: c.soft, fg: c.ac, size: new Size(36, 36), r: 18, pad: 9, padH: 9 })
  w.addSpacer(10)
  chips(w, s, ctx, c)
  return w
}
// المتوسط: العداد يسارًا والنص يمينًا (ترتيب العناصر في Scriptable من اليسار)
function mediumLayout(w, it, isQ, text, note, got, need, c) {
  const b2 = row(w, 12); b2.topAlignContent()
  const lft = colm(b2, 6); lft.centerAlignContent()
  if (isQ) {
    btn(lft, "tap", "الصفحة التالية", { text: "التالي ‹", bg: c.ac, fg: c.bg, fs: 13, pad: 8, padH: 14 })
    btn(lft, "qdone", "تمت القراءة", { text: "تمت ✓", bg: c.soft, fg: c.ac, fs: 12, pad: 6, padH: 14 })
  } else {
    tapButton(lft, it, got, need, c, 56)
    const sm = row(lft, 6)
    btn(sm, "prev", "رجوع", { sym: "arrow.uturn.backward", bg: c.soft, fg: c.ac, size: new Size(26, 26), r: 13, pad: 6, padH: 6, symSize: 11 })
    if (it.once) btn(sm, "once", "اكتفيت بمرة", { text: "مرة", bg: c.soft, fg: c.ac, size: new Size(26, 26), r: 13, pad: 3, padH: 3, fs: 10 })
    else btn(sm, "next", "تخطي", { sym: "forward.end", bg: c.soft, fg: c.ac, size: new Size(26, 26), r: 13, pad: 6, padH: 6, symSize: 11 })
  }
  const rt = colm(b2, 3)
  const r1 = row(rt, 0); r1.addSpacer(); txt(r1, text, isQ ? 14 : fsz(text, [18, 16, 14, 14]), c.fg, "medium", { lines: 5, min: 0.45, right: true })
  if (note) { const r2 = row(rt, 0); r2.addSpacer(); txt(r2, note, 10, c.sub, "", { lines: 1, min: 0.7, right: true }) }
  w.addSpacer()
  return w
}
function tapButton(p, it, got, need, c, d) {
  let g
  if (p.addProgress && need) g = p.addProgress((got / need) * 100, { style: "circular", thickness: d > 50 ? 5 : 4, progressColor: c.ac, trackColor: c.soft })
  else { g = p.addStack(); g.cornerRadius = d / 2; g.backgroundColor = c.soft }
  g.size = new Size(d, d); g.layoutVertically(); g.centerAlignContent()
  const t1 = row(g, 0); t1.addSpacer(); txt(t1, fmt(got), d > 50 ? 20 : 16, c.fg, "bold", { lines: 1, min: 0.5 }); t1.addSpacer()
  if (need) { const t2 = row(g, 0); t2.addSpacer(); txt(t2, "من " + need, 9, c.sub, "", { lines: 1, min: 0.6 }); t2.addSpacer() }
  g.setAction("عدّ مرة", { id: "tap" })
  return g
}
function bar(w, v, sec, h) {
  const d = new DrawContext(); d.size = new Size(300, h * 2); d.opaque = false; d.respectScreenScale = true
  const pth = (x, ww) => { const p = new Path(); p.addRoundedRect(new Rect(x, 0, ww, h * 2), h, h); return p }
  d.addPath(pth(0, 300)); d.setFillColor(Device.isUsingDarkAppearance() ? new Color(PAL.tasbeeh[3], 0.15) : new Color(PAL.tasbeeh[2], 0.1)); d.fillPath()
  const ww = Math.max(h * 2, 300 * Math.max(0, Math.min(1, v)))
  d.addPath(pth(300 - ww, ww)); d.setFillColor(new Color(PAL[sec][Device.isUsingDarkAppearance() ? 5 : 4])); d.fillPath()
  const im = w.addImage(d.getImage()); im.imageSize = new Size(300, h); im.resizable = true
}
function renderDone(w, s, ctx, fam, c, title) {
  w.addSpacer()
  const r = row(w, 6); r.addSpacer(); sym(r, "checkmark.seal.fill", fam === "small" ? 22 : 26, c.ac); r.addSpacer()
  w.addSpacer(6)
  const r2 = row(w, 0); r2.addSpacer(); txt(r2, "تمّت " + title, fam === "small" ? 14 : 16, c.fg, "bold", { lines: 1, min: 0.6 }); r2.addSpacer()
  if (fam !== "small") { const r3 = row(w, 0); r3.addSpacer(); txt(r3, "تقبّل الله منك", 12, c.sub, "", { lines: 1 }); r3.addSpacer() }
  w.addSpacer()
  const b = row(w, 8); b.addSpacer(); btn(b, "reset", "إعادة القسم", { text: "إعادة", sym: "arrow.counterclockwise", bg: c.soft, fg: c.ac, fs: 12 }); b.addSpacer()
  if (fam === "large") { w.addSpacer(10); chips(w, s, ctx, c) }
  return w
}
function chips(w, s, ctx, c) {
  const dk = dayKey(new Date()), L = s.log[dk] || {}, yL = s.log[dayKey(addD(new Date(), -1))] || {}
  const pr = Object.keys((L.prayer || {})).length
  const list = [["sleep", "النوم", !!(yL.sleep && new Date().getHours() < 12) || !!L.sleep], ["pm", "المساء", !!L.pm], ["prayer", "الصلوات " + pr + "/5", pr === 5], ["am", "الصباح", !!L.am], ["wake", "الاستيقاظ", !!L.wake]]
  const r = row(w, 5)
  for (const [k, name, ok] of list) {
    const on = ctx.sec === k
    const b = btn(r, "sec:" + k, "اعرض " + SEC[k].name, { text: (ok ? "✓ " : "") + name, bg: on ? c.ac : ok ? c.soft : Color.dynamic(new Color("#000000", 0.05), new Color("#FFFFFF", 0.08)), fg: on ? c.bg : c.ac, fs: 10, pad: 5, padH: 6, r: 9 })
  }
  r.addSpacer(0)
}
function nextRefresh(s, ctx) {
  const now = new Date(), cand = [new Date(now.getTime() + 60 * 60000)]
  if (s.loc) {
    for (let d = 0; d < 2; d++) {
      const day = addD(now, d), T = prayerTimes(day, s.loc.lat, s.loc.lng, s.set)
      for (const k of Object.keys(PRAYERS)) { const st = prayerStart(s, T, k, day); cand.push(st, new Date(st.getTime() + s.set.window * 60000)) }
      cand.push(T.fajr, T.sunrise, T.dhuhr, T.asr, T.maghrib, T.isha)
    }
    cand.push(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 30), new Date(now.getFullYear(), now.getMonth(), now.getDate(), 2, 0, 30))
  }
  if (ctx.until) cand.push(new Date(ctx.until))
  return new Date(Math.min(...cand.filter((d) => d > now).map((d) => d.getTime())) + 15000)
}

// ===================== واجهة السكربت =====================
async function app(s) {
  if (!s.loc || Date.now() - s.loc.at > 6 * 3600e3) await locate(s, !s.loc)
  await schedule(s, false); save(s)
  const t = new UITable(); t.showSeparators = false
  const draw = () => {
    t.removeAllRows()
    const ctx = context(s, new Date()), c = C(ctx.sec), L = items(s, ctx), P = ctx.needLoc ? { i: 0, c: 0 } : getProg(s, ctx)
    const it = L[Math.min(P.i || 0, L.length - 1)]
    const title = ctx.sec === "prayer" ? "أذكار بعد صلاة " + (ctx.prayer === "dhuhr" && new Date().getDay() === 5 ? "الجمعة" : PRAYERS[ctx.prayer]) : SEC[ctx.sec].name
    const head = new UITableRow(); head.height = 64; head.backgroundColor = c.bg
    const h1 = head.addText(title, (ctx.sec === "tasbeeh" ? "" : Math.min((P.i || 0) + 1, L.length) + " من " + L.length) + (ctx.manual ? " · اختيار يدوي" : "") + "   ▾ تغيير القسم"); h1.rightAligned(); h1.titleFont = Font.boldSystemFont(20); h1.titleColor = c.ac; h1.subtitleColor = c.sub; h1.subtitleFont = Font.systemFont(12)
    head.dismissOnSelect = false; head.onSelect = async () => { await chooseSection(s, ctx); save(s); draw() }; t.addRow(head)
    if (ctx.needLoc) { const r = new UITableRow(); r.height = 80; const x = r.addText("لم يُحدَّد الموقع", "اضغط لتحديد موقعك أو اختيار مدينتك"); x.rightAligned(); r.dismissOnSelect = false; r.onSelect = async () => { await locate(s, true); await schedule(s, true); save(s); draw() }; t.addRow(r); }
    else if (P.done) {
      const r = new UITableRow(); r.height = 90; r.backgroundColor = c.bg; const x = r.addText("✓ تمّت " + title, "تقبّل الله منك. اضغط لإعادة القسم"); x.centerAligned(); x.titleFont = Font.boldSystemFont(20); x.titleColor = c.ac
      r.dismissOnSelect = false; r.onSelect = () => { act(s, ctx, "reset"); save(s); draw() }; t.addRow(r)
    } else {
      const isQ = !!it.q
      if (isQ) {
        const parts = it.q === "sajda_mulk" ? [QURAN.sajda, QURAN.mulk] : [QURAN.imran]
        for (const p of parts) {
          const hr = new UITableRow(); hr.height = 44; const hx = hr.addText(it.q === "imran" ? "خواتيم سورة آل عمران" : "سورة " + p.name); hx.centerAligned(); hx.titleFont = Font.boldSystemFont(17); hx.titleColor = c.ac; t.addRow(hr)
          if (it.q === "sajda_mulk") { const bs = new UITableRow(); bs.height = 36; const bx = bs.addText("بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ"); bx.centerAligned(); bx.titleFont = Font.mediumSystemFont(17); t.addRow(bs) }
          p.v.forEach((v, i) => { const vr = new UITableRow(); vr.height = rowH(v + "  ﴿" + ((p.from || 1) + i) + "﴾", 19); const vx = vr.addText(v + "  ﴿" + ((p.from || 1) + i) + "﴾"); vx.rightAligned(); vx.titleFont = Font.systemFont(19); t.addRow(vr) })
        }
        const dn = new UITableRow(); dn.height = 64; dn.backgroundColor = c.bg; const dx = dn.addText("تمت القراءة ✓"); dx.centerAligned(); dx.titleFont = Font.boldSystemFont(18); dx.titleColor = c.ac
        dn.dismissOnSelect = false; dn.onSelect = () => { act(s, ctx, "qdone"); save(s); draw() }; t.addRow(dn)
      } else {
        const body = new UITableRow(); body.height = rowH(it.t, 21); const bx = body.addText(it.t); bx.rightAligned(); bx.titleFont = Font.mediumSystemFont(21)
        body.dismissOnSelect = false; body.onSelect = () => { act(s, ctx, "tap"); save(s); draw() }; t.addRow(body)
        if (it.note || it.f) { const fr = new UITableRow(); const ft = [it.note, it.f].filter(Boolean).join(" · "); fr.height = rowH(ft, 13); const fx = fr.addText(ft); fx.rightAligned(); fx.titleFont = Font.systemFont(13); fx.titleColor = c.sub; t.addRow(fr) }
        const cr = new UITableRow(); cr.height = 120; cr.backgroundColor = c.bg
        const cx = cr.addText(it.free ? String(P.c || 0) : (P.c || 0) + " / " + it.n, it.free ? "اضغط للعدّ" + (s.set.tasbeeh.n ? " · الهدف " + s.set.tasbeeh.n : "") + " · مجموع اليوم " + (P.total || 0) : "اضغط هنا أو على النص للعدّ"); cx.centerAligned(); cx.titleFont = Font.boldSystemFont(44); cx.titleColor = c.ac; cx.subtitleColor = c.sub
        cr.dismissOnSelect = false; cr.onSelect = () => { act(s, ctx, "tap"); save(s); draw() }; t.addRow(cr)
      }
      const nav = new UITableRow(); nav.height = 50
      const acts = ctx.sec === "tasbeeh" ? [["reset", "تصفير"], ["next", "ذكر آخر"], ["prev", "إنقاص"]] : [["reset", "إعادة القسم"], [it.once ? "once" : "next", it.once ? "اكتفيت بمرة" : "تخطي"], ["prev", "رجوع"]]
      for (const [id, label] of acts) { const b = nav.addButton(label); b.centerAligned(); b.onTap = () => { act(s, ctx, id); save(s); draw() } }
      t.addRow(nav)
      if (it.r) { const rr = new UITableRow(); const rt = "حصن المسلم (" + it.h + ") · " + it.r; rr.height = rowH(rt, 11); const rx = rr.addText(rt); rx.rightAligned(); rx.titleFont = Font.systemFont(11); rx.titleColor = Color.gray(); t.addRow(rr) }
    }
    // المواقيت
    if (ctx.T) {
      const tr = new UITableRow(); tr.height = 70
      for (const k of ["isha", "maghrib", "asr", "dhuhr", "fajr"]) { const x = tr.addText(hm(ctx.T[k]), PRAYERS[k]); x.centerAligned(); x.titleFont = Font.mediumSystemFont(14); x.subtitleFont = Font.systemFont(11); x.subtitleColor = Color.gray() }
      t.addRow(tr)
      const lr = new UITableRow(); lr.height = 34; const lx = lr.addText((s.loc.name || "موقعك") + " · " + (METHODS[s.set.method] || METHODS.uq).name + " · الإعدادات ⚙︎"); lx.centerAligned(); lx.titleFont = Font.systemFont(12); lx.titleColor = Color.gray()
      lr.dismissOnSelect = false; lr.onSelect = async () => { await settings(s); await schedule(s, true); save(s); draw() }; t.addRow(lr)
      const st = streak(s); if (st) { const sr = new UITableRow(); sr.height = 30; const sx = sr.addText("المحافظة على الصباح والمساء: " + st + " يوم متتالٍ"); sx.centerAligned(); sx.titleFont = Font.systemFont(12); sx.titleColor = c.ac; t.addRow(sr) }
    }
    t.reload()
  }
  draw(); await t.present()
}
function rowH(t, fs) { const w = (Device.screenSize().width - 40), per = Math.max(10, Math.floor(w / (fs * 0.52))); return Math.ceil(String(t).length / per) * fs * 1.75 + 28 }
function streak(s) { let n = 0, d = new Date(); const L0 = s.log[dayKey(d)]; if (!(L0 && L0.am && L0.pm)) d = addD(d, -1); for (; ;) { const L = s.log[dayKey(d)]; if (L && L.am && L.pm) { n++; d = addD(d, -1) } else break } return n }
async function chooseSection(s, ctx) {
  const keys = ["am", "pm", "prayer", "wake", "sleep", "tasbeeh"], a = new Alert(); a.title = "اختر القسم"
  keys.forEach((k) => a.addAction(SEC[k].name)); a.addAction("تلقائي حسب الوقت"); a.addCancelAction("إلغاء")
  const i = await a.presentSheet(); if (i < 0) return
  if (i === keys.length) { s.manual = null; return }
  setManual(s, keys[i], ctx)
}
async function settings(s) {
  for (; ;) {
    const S = s.set, a = new Alert(); a.title = "الإعدادات"; a.message = "أذكاري " + VERSION + " · المصدر: حصن المسلم"
    const opts = [
      ["ver", "الأذكار: " + (S.short ? "المختصرة" : "الكاملة")],
      ["loc", "الموقع: " + ((s.loc && s.loc.name) || "غير محدد") + " (تحديث)"],
      ["city", "اختيار مدينة يدويًا"],
      ["method", "طريقة الحساب: " + (METHODS[S.method] || METHODS.uq).name],
      ["asr", "العصر: " + (S.asr === "hanafi" ? "حنفي" : "الجمهور")],
      ["iqama", "مدة الإقامة لكل صلاة"],
      ["notify", "التنبيهات"],
      ["sleep", "تنبيه النوم: " + (S.sleepAt || "مع وضع النوم فقط")],
      ["tas", "السبحة: " + TASBEEH[S.tasbeeh.t] + " · " + (S.tasbeeh.n || "بدون حد")],
      ["help", "طريقة ربط أذكار النوم بوضع النوم"],
    ]
    opts.forEach((o) => a.addAction(o[1])); a.addCancelAction("تم")
    const i = await a.presentSheet(); if (i < 0) return
    const k = opts[i][0]
    if (k === "ver") S.short = !S.short
    if (k === "loc") { if (!(await locate(s, false))) await msg("تعذّر تحديد الموقع", "تأكد من السماح لـ Scriptable باستخدام الموقع، أو اختر مدينتك يدويًا.") }
    if (k === "city") await pickCity(s)
    if (k === "method") { const m = Object.keys(METHODS), b = new Alert(); b.title = "طريقة الحساب"; m.forEach((x) => b.addAction(METHODS[x].name)); b.addCancelAction("إلغاء"); const j = await b.presentSheet(); if (j >= 0) S.method = m[j] }
    if (k === "asr") S.asr = S.asr === "hanafi" ? "std" : "hanafi"
    if (k === "iqama") {
      const b = new Alert(); b.title = "مدة الإقامة بالدقائق"; b.message = "بعد الأذان. وتُضاف مدة الصلاة، ثم تظهر أذكار بعد الصلاة " + S.window + " دقيقة."
      const ks = ["fajr", "dhuhr", "asr", "maghrib", "isha"]; ks.forEach((x) => b.addTextField(PRAYERS[x], String(S.iqama[x])))
      b.addTextField("الجمعة (من الأذان إلى بدء الصلاة)", String(S.iqama.jumuah)); b.addTextField("مدة الصلاة", String(S.pray)); b.addAction("حفظ"); b.addCancelAction("إلغاء")
      if ((await b.presentAlert()) === 0) { ks.forEach((x, j) => { const v = parseInt(toEn(b.textFieldValue(j))); if (v >= 0 && v < 120) S.iqama[x] = v }); const j2 = parseInt(toEn(b.textFieldValue(5))); if (j2 >= 0 && j2 < 150) S.iqama.jumuah = j2; const p = parseInt(toEn(b.textFieldValue(6))); if (p >= 0 && p < 60) S.pray = p }
    }
    if (k === "notify") {
      for (; ;) {
        const N = S.notify, b = new Alert(); b.title = "التنبيهات"
        const ns = [["prayer", "بعد كل صلاة"], ["am", "أذكار الصباح"], ["pm", "أذكار المساء"], ["sleep", "أذكار النوم (بوقت ثابت)"]]
        ns.forEach(([x, n]) => b.addAction((N[x] ? "✓ " : "○ ") + n)); b.addCancelAction("تم")
        const j = await b.presentSheet(); if (j < 0) break; N[ns[j][0]] = !N[ns[j][0]]
      }
    }
    if (k === "sleep") { const b = new Alert(); b.title = "وقت تنبيه أذكار النوم"; b.message = "اكتب الوقت بنظام 24 ساعة مثل 23:00، أو اتركه فارغًا للاكتفاء بالتنبيه عند بدء وضع النوم."; b.addTextField("23:00", S.sleepAt); b.addAction("حفظ"); b.addCancelAction("إلغاء"); if ((await b.presentAlert()) === 0) { const v = toEn(b.textFieldValue(0)).trim(); S.sleepAt = /^\d{1,2}:\d{2}$/.test(v) ? v : "" } }
    if (k === "tas") {
      const b = new Alert(); b.title = "ذكر السبحة"; TASBEEH.forEach((x) => b.addAction(x)); b.addCancelAction("إلغاء"); const j = await b.presentSheet()
      if (j >= 0) { S.tasbeeh.t = j; const c2 = new Alert(); c2.title = "الهدف"; ["33", "100", "1000", "بدون حد"].forEach((x) => c2.addAction(x)); const q = await c2.presentSheet(); S.tasbeeh.n = [33, 100, 1000, 0][q] ?? S.tasbeeh.n; s.tasbeeh.c = 0 }
    }
    if (k === "help") await msg("ربط أذكار النوم بوضع النوم", "1) افتح تطبيق الاختصارات ← الأتمتة ← أتمتة جديدة.\n2) اختر «التركيز» ← «النوم» ← «عند التشغيل»، واختر «تشغيل فورًا».\n3) أضف إجراء «Run Script» من Scriptable واختر «" + Script.name() + "»، واكتب في Parameter كلمة sleep.\nعندها يصلك تنبيه أذكار النوم ويعرضها الويدجت وقت ما تبدأ النوم فعلًا.")
  }
}
const toEn = (v) => String(v || "").replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d))
async function msg(t, m) { const a = new Alert(); a.title = t; a.message = m; a.addAction("حسنًا"); await a.presentAlert() }

// ===================== التشغيل =====================
const S = load()
const param = String((args.shortcutParameter ?? (args.queryParameters || {}).mode ?? args.widgetParameter ?? "")).trim().toLowerCase()
if (param === "sleep" && !config.runsInWidget) {
  const now = new Date(); setManual(S, "sleep", {}); S.manual.until = now.getTime() + 6 * 3600e3; save(S)
  if (S.set.notify.sleep) { const n = new Notification(); n.identifier = "azkar-sleep-now"; n.title = "أذكار النوم"; n.body = "قبل أن تنام: باسمك ربي وضعت جنبي…"; n.threadIdentifier = "azkar"; n.scriptName = Script.name(); await n.schedule() }
  Script.complete()
} else if (config.runsInWidget || config.runsInAccessoryWidget) {
  const now = new Date()
  if (!S.loc) await locate(S, false)
  let ctx = context(S, now)
  if (param && SEC[param] && !(args.widgetAction && String(args.widgetAction.id || "").startsWith("sec:"))) { const keep = S.manual; setManual(S, param, ctx); ctx = { ...S.manual, T: ctx.T }; S.manual = keep }
  if (args.widgetAction && args.widgetAction.id) { act(S, ctx, String(args.widgetAction.id)); if (String(args.widgetAction.id).startsWith("sec:")) ctx = context(S, now) }
  await schedule(S, false); save(S)
  Script.setWidget(render(S, ctx, config.widgetFamily || "medium"))
  Script.complete()
} else {
  await app(S)
  Script.complete()
}
