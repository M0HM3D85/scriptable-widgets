// ===================== الإعدادات الافتراضية =====================
const VERSION = "1.1.1"
const DEF = {
  v: 1,
  loc: null, // {lat, lng, at, name}
  set: {
    method: "uq", asr: "std", short: false,
    iqama: { fajr: 25, dhuhr: 20, asr: 20, maghrib: 10, isha: 20, jumuah: 30 },
    pray: 10, window: 30,
    notify: { am: true, pm: true, prayer: true, sleep: true },
    amAfter: 15, pmAfter: 15, sleepAt: "", // "23:00" أو فارغ = مع وضع النوم فقط
    tasbeeh: { t: 0, n: 33 }, font: "DecoTypeNaskh", spacing: 5,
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
  if (ctx.sec === "sleep") return AZKAR.sleep.flatMap((x) => x.rounds ? [1, 2, 3].flatMap((r) => [IKHLAS, FALAQ, NAS].map((t, j) => ({ ...x, a: t, t, n: 1, rounds: 0, note: (j === 0 ? "اجمع كفّيك وانفث فيهما · " : j === 2 ? "ثم امسح بهما جسدك · " : "") + "الجولة " + r + " من 3" }))) : [{ ...x, t: x.a }])
  if (ctx.sec === "wake") return AZKAR.wake.map((x) => ({ ...x, t: x.a }))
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

// ===================== الويدجت (تصميم زلّيج) =====================
// تدرّج رأس كل قسم: [من، إلى] — والخلفية الفاتحة/الداكنة للجسم ولون الحبر
const ZL = {
  wake: { g: ["#D9794A", "#A9442A"], ink: "#4A1F10", inkD: "#F8DFD3", soft: "#FBE5DA", softD: "#3A211A", acc: "#B9502A", accD: "#EF9068", tint: "#FCEEE6", tintD: "#1F1411" },
  am: { g: ["#C27A12", "#9A4E1B"], ink: "#3B2A0B", inkD: "#F6E8CC", soft: "#F6E3C2", softD: "#3A2C14", acc: "#B06F12", accD: "#E9B24E", tint: "#FBF2E2", tintD: "#1E170D" },
  prayer: { g: ["#11805F", "#0E5E73"], ink: "#0B3B2E", inkD: "#D5F1E4", soft: "#C8EBDD", softD: "#163A30", acc: "#11805F", accD: "#4EC79E", tint: "#EAF5F0", tintD: "#0C1F1A" },
  pm: { g: ["#5A4FC4", "#2E2A7A"], ink: "#25225A", inkD: "#E7E5FB", soft: "#DDDAF6", softD: "#25234A", acc: "#5A4FC4", accD: "#A79FF2", tint: "#EFEEFB", tintD: "#141327" },
  sleep: { g: ["#2F4F86", "#16213D"], ink: "#1A2438", inkD: "#DCE3F1", soft: "#D6DEEC", softD: "#1C273B", acc: "#3D5A8E", accD: "#8EA8D8", tint: "#EDF0F6", tintD: "#0E1320" },
  tasbeeh: { g: ["#5F6B63", "#2F3A34"], ink: "#1E1E1E", inkD: "#F2F2F2", soft: "#E3E6E4", softD: "#26302B", acc: "#4F5B54", accD: "#AEBDB3", tint: "#F3F4F3", tintD: "#121513" },
}
const dyn = (a, b, al = 1) => Color.dynamic(new Color(a, al), new Color(b, al))
const Z = (sec) => { const z = ZL[sec]; return { ink: dyn(z.ink, z.inkD), sub: dyn(z.ink, z.inkD, 0.62), soft: dyn(z.soft, z.softD), acc: dyn(z.acc, z.accD), tint: dyn(z.tint, z.tintD), muted: dyn("#F1F1EF", "#2A2A2C"), mutedInk: dyn("#5F5E5A", "#B4B2A9"), white: new Color("#FFFFFF"), z } }
const FONTS = [["", "خط النظام"], ["DecoTypeNaskh", "النسخ"], ["GeezaPro", "جيزة"], ["AlNile", "النيل"], ["Damascus", "دمشق"]]
const SPACING = [[0, "عادي"], [5, "متوسط"], [10, "واسع"]]
let FONT_NAME = ""
function F(size, weight) {
  if (FONT_NAME) { try { return new Font(FONT_NAME, size) } catch (e) { } }
  return weight === "bold" ? Font.boldSystemFont(size) : weight === "medium" ? Font.mediumSystemFont(size) : Font.systemFont(size)
}
const UIF = (size, weight) => weight === "bold" ? Font.boldSystemFont(size) : weight === "medium" ? Font.mediumSystemFont(size) : Font.systemFont(size)
function txt(p, t, size, color, weight, opts = {}) {
  const x = p.addText(String(t)); x.font = opts.zikr ? F(size, weight) : UIF(size, weight)
  x.textColor = color; if (opts.lines != null) x.lineLimit = opts.lines; x.minimumScaleFactor = opts.min || 0.75
  if (opts.right) x.rightAlignText(); if (opts.center) x.centerAlignText(); return x
}
function row(p, sp = 6) { const r = p.addStack(); r.layoutHorizontally(); r.centerAlignContent(); r.spacing = sp; return r }
function colm(p, sp = 0) { const r = p.addStack(); r.layoutVertically(); r.spacing = sp; return r }
function sym(p, name, size, color) { const sf = SFSymbol.named(name) || SFSymbol.named("circle"); sf.applyFont(Font.mediumSystemFont(size)); const im = p.addImage(sf.image); im.imageSize = new Size(size, size); im.tintColor = color; return im }
function chip(p, t, bg, fg, o = {}) { const c = row(p, 3); c.setPadding(4, 7, 4, 7); c.cornerRadius = 8; c.backgroundColor = bg; txt(c, t, o.fs || 10, fg, o.w || "medium", { lines: 1, min: 0.7 }); if (o.id) c.setAction(o.label || t, { id: o.id }); return c }
function iconBtn(p, id, label, symName, z, d) { const b = row(p, 0); b.size = new Size(d, d); b.cornerRadius = d * 0.3; b.backgroundColor = z.soft; b.addSpacer(); sym(b, symName, 16, z.acc); b.addSpacer(); b.setAction(label, { id }); return b }
const fmt = (n) => String(n)
const plain = (t) => String(t).replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08FF\u0640]/g, "")
// ---------- رسومات ----------
function hexRGB(h) { h = h.replace("#", ""); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) }
function mix(a, b, t) { const A = hexRGB(a), B = hexRGB(b); return "#" + A.map((x, i) => Math.round(x + (B[i] - x) * t).toString(16).padStart(2, "0")).join("") }
function headerImage(z, w, h, prog) {
  const d = new DrawContext(); d.size = new Size(w, h); d.opaque = false; d.respectScreenScale = true
  const N = 48; for (let i = 0; i < N; i++) { d.setFillColor(new Color(mix(z.g[1], z.g[0], i / (N - 1)))); d.fillRect(new Rect((w / N) * i, 0, w / N + 1, h)) }
  // زخرفة زلّيج: نجمة ثمانية مكررة
  d.setStrokeColor(new Color("#FFFFFF", 0.13)); d.setLineWidth(1)
  const S = 30
  for (let x = -S; x < w + S; x += S) for (let y = -S / 2; y < h + S; y += S) starPath(d, x + S / 2, y + S / 2, 7, false)
  return d.getImage()
}
function starPath(d, cx, cy, r, fill) {
  for (const rot of [0, Math.PI / 4]) {
    const p = new Path(), pts = [0, 1, 2, 3].map((k) => { const a = rot + Math.PI / 4 + (k * Math.PI) / 2; return new Point(cx + r * Math.SQRT2 * Math.cos(a), cy + r * Math.SQRT2 * Math.sin(a)) })
    p.addLines(pts); p.closeSubpath(); d.addPath(p); if (fill) d.fillPath(); else d.strokePath()
  }
}
function starImage(size, stroke, fillC) { const d = new DrawContext(); d.size = new Size(size, size); d.opaque = false; d.respectScreenScale = true; const r = size * 0.33; if (fillC) { d.setFillColor(fillC); starPath(d, size / 2, size / 2, r, true) } if (stroke) { d.setStrokeColor(stroke); d.setLineWidth(1); starPath(d, size / 2, size / 2, r, false) } return d.getImage() }
function lineImage(w, h, col, v) { const d = new DrawContext(); d.size = new Size(w, h); d.opaque = false; d.respectScreenScale = true; d.setFillColor(col[0]); const p = new Path(); p.addRoundedRect(new Rect(0, 0, w, h), h / 2, h / 2); d.addPath(p); d.fillPath(); if (v > 0) { const ww = Math.max(h, w * Math.min(1, v)); const q = new Path(); q.addRoundedRect(new Rect(w - ww, 0, ww, h), h / 2, h / 2); d.setFillColor(col[1]); d.addPath(q); d.fillPath() } return d.getImage() }
function fillImage(v, bgHex, fgHex) { const d = new DrawContext(); d.size = new Size(200, 10); d.opaque = true; d.setFillColor(new Color(bgHex)); d.fillRect(new Rect(0, 0, 200, 10)); d.setFillColor(new Color(fgHex)); const ww = 200 * Math.min(1, v); d.fillRect(new Rect(200 - ww, 0, ww, 10)); return d.getImage() }
function divider(p, z, w) { const r = row(p, 6); const a = r.addImage(starImage(10, null, z.accRaw)); a.imageSize = new Size(9, 9); const l = r.addImage(lineImage(260, 2, [z.lineRaw, z.lineRaw], 0)); l.imageSize = new Size(w - 40, 1); l.resizable = true; const b = r.addImage(starImage(10, null, z.accRaw)); b.imageSize = new Size(9, 9); return r }
// ---------- النص مع تباعد الأسطر ----------
function widgetWidth(fam) { const sw = Device.screenSize().width; const large = sw <= 375 ? 329 : sw <= 393 ? 338 : sw <= 402 ? 345 : 364; return fam === "extraLarge" ? large + 4 : large }
function zikrBlock(p, t, fs, z, maxLines, availW, gap) {
  if (!gap) { const rr = row(p, 0); rr.addSpacer(); txt(rr, t, fs, z.ink, "medium", { zikr: 1, lines: maxLines, min: 0.5, right: true }); return }
  const per = Math.max(8, Math.floor(availW / (fs * 0.47))), words = String(t).split(/\s+/), lines = []
  let cur = ""
  for (const wd of words) { const nx = cur ? cur + " " + wd : wd; if (plain(nx).length > per && cur) { lines.push(cur); cur = wd } else cur = nx }
  if (cur) lines.push(cur)
  if (lines.length > maxLines) return zikrBlock(p, t, fs, z, maxLines, availW, 0)
  const box = colm(p, gap)
  for (const x of lines) { const rr = row(box, 0); rr.addSpacer(); txt(rr, x, fs, z.ink, "medium", { zikr: 1, lines: 1, min: 0.8, right: true }) }
}
const fsz = (t, a) => { const n = plain(t).length; return n < 25 ? a[0] : n < 80 ? a[1] : n < 170 ? a[2] : a[3] }

function render(s, ctx, fam) {
  FONT_NAME = s.set.font || ""
  const sec = ctx.sec, z = Z(sec), w = new ListWidget()
  z.accRaw = new Color(Device.isUsingDarkAppearance() ? z.z.accD : z.z.acc); z.lineRaw = new Color(Device.isUsingDarkAppearance() ? z.z.accD : z.z.acc, 0.35)
  const grad = new LinearGradient(); grad.colors = [dyn("#FFFFFF", z.z.tintD), z.tint]; grad.locations = [0, 1]; w.backgroundGradient = grad
  const P = ctx.needLoc ? { i: 0, c: 0 } : getProg(s, ctx), L = items(s, ctx)
  const it = L[Math.min(P.i || 0, L.length - 1)], done = !!P.done
  const title = sec === "prayer" ? "بعد صلاة " + (ctx.prayer === "dhuhr" && new Date().getDay() === 5 ? "الجمعة" : PRAYERS[ctx.prayer]) : SEC[sec].name
  const isQ = it && it.q, pages = isQ ? qPages(it.q, PAGE_BUDGET) : null
  const need = it ? (isQ ? pages.length : it.n) : 0, got = isQ ? (P.pg || 0) : P.c || 0
  w.refreshAfterDate = nextRefresh(s, ctx)

  // ---------- شاشة القفل ----------
  if (fam === "accessoryInline") { txt(w, done ? "✓ " + title : title + " " + (it.free ? got : got + "/" + need), 12, Color.white(), "medium"); return w }
  if (fam === "accessoryCircular") {
    const g = w.addProgress ? w.addProgress(need ? (got / need) * 100 : 0, { style: "circular", thickness: 5, progressColor: Color.white(), trackColor: new Color("#FFFFFF", 0.25) }) : w.addStack()
    g.layoutVertically(); g.centerAlignContent(); txt(g, done ? "✓" : fmt(got), 15, Color.white(), "bold", { center: true }); if (!done && need) txt(g, "/" + need, 8, Color.white(), "", { center: true })
    return w
  }
  if (fam === "accessoryRectangular") {
    const top = row(w, 4); txt(top, done ? "✓ تمّت" : (it.free ? got : (P.i || 0) + 1 + "/" + L.length), 11, Color.white(), "bold"); top.addSpacer(); txt(top, title, 11, Color.white(), "medium", { lines: 1 })
    txt(w, done ? "اكتمل الورد، تقبّل الله" : isQ ? "سورة " + pages[P.pg || 0].name : it.t, 12, Color.white(), "", { lines: 2, min: 0.6, right: true })
    return w
  }
  // ---------- الصغير والمتوسط: ملاحظة ----------
  if (fam === "small" || fam === "medium") {
    const hg = new LinearGradient(); hg.colors = [new Color(z.z.g[0]), new Color(z.z.g[1])]; hg.locations = [0, 1]; hg.startPoint = new Point(1, 0); hg.endPoint = new Point(0, 1); w.backgroundGradient = hg
    w.setPadding(12, 14, 12, 14); w.addSpacer()
    const r0 = row(w, 0); r0.addSpacer(); const st = r0.addImage(starImage(40, new Color("#FFFFFF", 0.9), new Color("#FFFFFF", 0.15))); st.imageSize = new Size(34, 34); r0.addSpacer()
    w.addSpacer(6)
    const r1 = row(w, 0); r1.addSpacer(); txt(r1, "أذكاري", 14, Color.white(), "bold"); r1.addSpacer()
    const r2 = row(w, 0); r2.addSpacer(); txt(r2, "استخدم الحجم الكبير أو الأكبر لعرض أوضح", 11, new Color("#FFFFFF", 0.85), "", { lines: 2, center: true }); r2.addSpacer()
    w.addSpacer(); return w
  }
  const XL = fam === "extraLarge", W = widgetWidth(fam)
  w.setPadding(0, 0, 0, 0)
  // ---------- الرأس ----------
  const hh = XL ? 92 : 78
  const head = colm(w, 0); head.size = new Size(W, hh); head.backgroundImage = headerImage(z.z, W, hh); head.cornerRadius = 22; head.setPadding(12, 16, 12, 16)
  const hr = row(head, 10)
  const nextT = nextKeyTime(s, ctx)
  if (nextT) { const nb = row(hr, 0); nb.setPadding(4, 9, 4, 9); nb.cornerRadius = 10; nb.backgroundColor = new Color("#FFFFFF", 0.18); txt(nb, nextT, 11, Color.white(), "medium", { lines: 1 }) }
  hr.addSpacer()
  const tc = colm(hr, 1); const t1 = row(tc, 0); t1.addSpacer(); txt(t1, title, XL ? 19 : 17, Color.white(), "bold", { lines: 1, min: 0.7 }); const t2 = row(tc, 0); t2.addSpacer(); txt(t2, hijri(new Date()) + (XL && (sec === "am" || sec === "pm") ? " · " + (s.set.short ? "المختصرة" : "الكاملة") : ""), 11, new Color("#FFFFFF", 0.86), "", { lines: 1 })
  const md = row(hr, 0); const ms = XL ? 38 : 34; md.size = new Size(ms, ms); md.backgroundImage = starImage(ms, new Color("#FFFFFF", 0.95), new Color("#FFFFFF", 0.18)); md.addSpacer(); sym(md, SEC[sec].icon, XL ? 15 : 14, Color.white()); md.addSpacer()
  head.addSpacer()
  if (sec !== "tasbeeh" && L.length > 1) { const pv = done ? 1 : ((P.i || 0) + (need ? got / need : 0)) / L.length; const bi = head.addImage(lineImage(300, 4, [new Color("#FFFFFF", 0.22), Color.white()], pv)); bi.imageSize = new Size(W - 32, 4); bi.resizable = true }

  const body = colm(w, 0); body.setPadding(10, 16, XL ? 12 : 10, 16)
  if (ctx.needLoc) { body.addSpacer(); txt(body, "افتح السكربت مرة واحدة لتحديد موقعك وحساب مواقيت الصلاة", 14, z.ink, "medium", { right: true, lines: 3 }); body.addSpacer(); return w }
  if (done) { renderDone(body, s, ctx, fam, z, title); return w }

  // ملصقات
  const cr = row(body, 6); cr.addSpacer()
  if (it.h) chip(cr, "حصن المسلم · " + it.h, z.muted, z.mutedInk)
  if (!it.free && need > 1 && !isQ) chip(cr, need + (need <= 10 ? (need === 2 ? " مرتان" : need <= 10 && need > 2 ? " مرات" : " مرة") : " مرة"), z.soft, z.ink)
  if (sec !== "tasbeeh") chip(cr, "الذكر " + ((P.i || 0) + 1) + " من " + L.length, z.soft, z.ink)
  // النص
  const text = isQ ? pages[P.pg || 0].t : it.t
  const gap = s.set.spacing || 0
  const short = plain(text).length < 80
  body.addSpacer(short && !XL ? null : 10)
  const fs = isQ ? 17 : fsz(text, XL ? [32, 22, 19, 17] : [30, 20, 17, 15])
  zikrBlock(body, text, fs, z, isQ ? (XL ? 12 : 8) : XL ? 12 : 7, W - 32, gap)
  if (it.note && !isQ) { body.addSpacer(6); const nr = row(body, 0); nr.addSpacer(); txt(nr, it.note, 11, z.sub, "medium", { lines: 1, min: 0.7 }) }
  if (isQ) { body.addSpacer(4); const qr = row(body, 0); qr.addSpacer(); txt(qr, "سورة " + pages[P.pg || 0].name + " · الآيات " + pages[P.pg || 0].a + "–" + pages[P.pg || 0].b + " · صفحة " + ((P.pg || 0) + 1) + " من " + pages.length, 10, z.sub, "", { lines: 1 }) }
  body.addSpacer(short && !XL ? null : 10)
  if (!XL) body.addSpacer()
  // الفاصل
  divider(body, z, W - 32); body.addSpacer(10)
  // العداد
  const ctr = row(body, 10)
  if (it.once) iconBtn(ctr, "once", "اكتفيت بمرة", "1.circle", z, 48)
  else iconBtn(ctr, "next", "تخطي", "forward.end", z, 48)
  iconBtn(ctr, "prev", "رجوع", "arrow.uturn.backward", z, 48)
  const tap = row(ctr, 8); tap.size = new Size(0, 48); tap.cornerRadius = 15
  // تعبئة التقدّم بتدرّج حادّ (يتبع الوضع الليلي تلقائيًا)
  const v = Math.max(0, Math.min(1, need ? got / need : 0)), fillC = dyn(mix(z.z.acc, z.z.soft, 0.35), mix(z.z.accD, z.z.softD, 0.45)), tg = new LinearGradient()
  tg.colors = [z.soft, z.soft, fillC, fillC]; tg.locations = [0, Math.max(0.0001, 1 - v), Math.max(0.0001, 1 - v), 1]; tg.startPoint = new Point(0, 0.5); tg.endPoint = new Point(1, 0.5); tap.backgroundGradient = tg
  tap.addSpacer()
  const pill = row(tap, 0); pill.setPadding(2, 9, 2, 9); pill.cornerRadius = 8; pill.backgroundColor = Color.dynamic(new Color("#FFFFFF"), new Color("#000000", 0.35))
  txt(pill, isQ ? ((P.pg || 0) + 1) + " / " + pages.length : it.free ? fmt(got) + (need ? " / " + need : "") : got + " / " + need, 15, z.ink, "bold", { lines: 1 })
  txt(tap, isQ ? ((P.pg || 0) + 1 < pages.length ? "الصفحة التالية" : "تمت القراءة") : "اضغط للعدّ", 16, z.ink, "bold", { lines: 1, min: 0.7 })
  tap.addSpacer(); tap.setAction(isQ ? "الصفحة التالية" : "عدّ مرة", { id: "tap" })

  if (XL) {
    // التالي
    const nx = L[(P.i || 0) + 1]
    if (nx) {
      body.addSpacer(12)
      const nc = colm(body, 2); nc.setPadding(9, 12, 9, 12); nc.cornerRadius = 14; nc.borderWidth = 1; nc.borderColor = z.lineRaw
      const a = row(nc, 0); a.addSpacer(); txt(a, "التالي · " + (nx.q ? "قراءة" : nx.n === 1 ? "مرة واحدة" : nx.n + " مرة"), 10, z.sub, "medium")
      const b = row(nc, 0); b.addSpacer(); txt(b, nx.q ? nx.a : nx.a || nx.t, 13, z.ink, "", { zikr: 1, lines: 1, min: 0.8, right: true })
    }
    body.addSpacer(12); divider(body, z, W - 32); body.addSpacer(10)
    if (ctx.T) times(body, s, ctx, z)
    body.addSpacer()
    chips(body, s, ctx, z)
    const stk = streak(s); if (stk) { body.addSpacer(6); const sr = row(body, 0); sr.addSpacer(); txt(sr, "المحافظة على الصباح والمساء: " + stk + " يوم متتالٍ", 10, z.sub, ""); sr.addSpacer() }
  } else { body.addSpacer(10); chips(body, s, ctx, z) }
  return w
}
function hijri(d) { try { return new Intl.DateTimeFormat("ar-SA-u-ca-islamic-umalqura", { weekday: "long", day: "numeric", month: "long" }).format(d) } catch (e) { return "" } }
function nextKeyTime(s, ctx) {
  if (!ctx.T) return ""
  const now = new Date(), T = ctx.T
  if (ctx.sec === "am" && now < T.sunrise) return "الشروق " + hm(T.sunrise).replace(/ ?[صم]$/, "")
  if (ctx.sec === "pm" && now < T.maghrib) return "المغرب " + hm(T.maghrib).replace(/ ?[صم]$/, "")
  for (const k of Object.keys(PRAYERS)) if (T[k] > now) return PRAYERS[k] + " " + hm(T[k]).replace(/ ?[صم]$/, "")
  return ""
}
function times(p, s, ctx, z) {
  const now = new Date(), T = ctx.T; let nk = Object.keys(PRAYERS).find((k) => T[k] > now)
  const r = row(p, 5)
  for (const k of ["isha", "maghrib", "asr", "dhuhr", "fajr"]) {
    const on = k === nk, c = colm(r, 1); c.setPadding(5, 0, 5, 0); c.cornerRadius = 9; c.backgroundColor = on ? z.acc : z.muted; c.size = new Size(0, 40)
    const a = row(c, 0); a.addSpacer(); txt(a, PRAYERS[k], 10, on ? Color.white() : z.mutedInk, ""); a.addSpacer()
    const b = row(c, 0); b.addSpacer(); txt(b, hm(T[k]).replace(/ ?[صم]$/, ""), 12, on ? Color.white() : z.mutedInk, "bold"); b.addSpacer()
  }
}
function renderDone(p, s, ctx, fam, z, title) {
  p.addSpacer()
  const r = row(p, 0); r.addSpacer(); const im = r.addImage(starImage(60, z.accRaw, new Color(z.z.acc, 0.15))); im.imageSize = new Size(56, 56); r.addSpacer()
  p.addSpacer(8)
  const r2 = row(p, 0); r2.addSpacer(); txt(r2, "تمّت " + title, 18, z.ink, "bold", { lines: 1, min: 0.6 }); r2.addSpacer()
  const r3 = row(p, 0); r3.addSpacer(); txt(r3, "تقبّل الله منك", 12, z.sub, "", { lines: 1 }); r3.addSpacer()
  p.addSpacer(12)
  const b = row(p, 0); b.addSpacer(); chip(b, "↺  إعادة القسم", z.soft, z.ink, { id: "reset", fs: 12 }); b.addSpacer()
  p.addSpacer()
  if (fam === "extraLarge" && ctx.T) { times(p, s, ctx, z); p.addSpacer(10) }
  chips(p, s, ctx, z)
}
function chips(p, s, ctx, z) {
  const dk = dayKey(new Date()), L = s.log[dk] || {}, yL = s.log[dayKey(addD(new Date(), -1))] || {}
  const pr = Object.keys((L.prayer || {})).length
  const list = [["sleep", "النوم", !!(yL.sleep && new Date().getHours() < 12) || !!L.sleep], ["pm", "المساء", !!L.pm], ["prayer", "الصلوات " + pr + "/5", pr === 5], ["am", "الصباح", !!L.am], ["wake", "الاستيقاظ", !!L.wake]]
  const r = row(p, 5); r.addSpacer()
  for (const [k, name, ok] of list) { const on = ctx.sec === k; chip(r, (ok ? "✓ " : "") + name, on ? z.acc : ok ? z.soft : z.muted, on ? Color.white() : ok ? z.ink : z.mutedInk, { id: "sec:" + k, label: "اعرض " + SEC[k].name }) }
  r.addSpacer()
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
        const body = new UITableRow(); body.height = rowH(it.t, 22) + (s.set.spacing || 0) * 3; FONT_NAME = s.set.font || ""; const bx = body.addText(it.t); bx.rightAligned(); bx.titleFont = F(22, "medium")
        body.dismissOnSelect = false; body.onSelect = () => { act(s, ctx, "tap"); save(s); draw() }; t.addRow(body)
        if (it.note) { const fr = new UITableRow(); const ft = it.note; fr.height = rowH(ft, 13); const fx = fr.addText(ft); fx.rightAligned(); fx.titleFont = Font.systemFont(13); fx.titleColor = c.sub; t.addRow(fr) }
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
      ["font", "خط الأذكار: " + ((FONTS.find((f) => f[0] === (S.font || "")) || FONTS[0])[1])],
      ["gap", "تباعد الأسطر في الويدجت: " + ((SPACING.find((x) => x[0] === (S.spacing || 0)) || SPACING[0])[1])],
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
    if (k === "font") { const b = new Alert(); b.title = "خط الأذكار"; b.message = "خطوط iPhone المثبتة. إن لم يتوفر خط على جهازك يظهر خط النظام."; FONTS.forEach((f) => b.addAction(f[1])); b.addCancelAction("إلغاء"); const j = await b.presentSheet(); if (j >= 0) S.font = FONTS[j][0] }
    if (k === "gap") { const b = new Alert(); b.title = "تباعد الأسطر"; SPACING.forEach((x) => b.addAction(x[1])); b.addCancelAction("إلغاء"); const j = await b.presentSheet(); if (j >= 0) S.spacing = SPACING[j][0] }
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
