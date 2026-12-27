// ===== โมเดลวิเคราะห์นักเรียน + เรขาคณิตกราฟที่ใช้ร่วมกัน (หน้าเว็บ และ ภาพ PNG) =====
const MIN_PEER = 5, r2 = n => Math.round(n * 100) / 100;
const VIEWS = [["all", "ทั้งหมด (ม.3 และ ม.6)"], ["3", "เฉพาะ ม.3"], ["6", "เฉพาะ ม.6"]];
function getView() {
  let v = urlParams().get("view");
  if (!v) { try { v = sessionStorage.getItem("te_view"); } catch (e) {} }
  return ["all", "3", "6"].includes(v) ? v : "all";
}
function setView(v) {
  try { sessionStorage.setItem("te_view", v); } catch (e) {}
  const p = urlParams(); p.set("view", v); history.replaceState(null, "", "?" + p.toString());
}
const SER = { 3: { name: "ม.3", stroke: "#fbc02b", bar: "#E8A612", txt: "#C28E0E" }, 6: { name: "ม.6", stroke: "#1cae6c", bar: "#2D6A4F", txt: "#1B4332" } };
const GBANDS = [{ t: "< 2.00", lo: 0, hi: 2, c: "#B23A3A" }, { t: "2.00–2.49", lo: 2, hi: 2.5, c: "#E8A612" }, { t: "2.50–2.99", lo: 2.5, hi: 3, c: "#CBB35A" }, { t: "3.00–3.49", lo: 3, hi: 3.5, c: "#88B04B" }, { t: "3.50–4.00", lo: 3.5, hi: 4.01, c: "#2D6A4F" }];

function levelModel(ALL, s, lv) {
  const L = LV(s, lv), peers = ALL.filter(x => { const v = LV(x, lv); return v.y === L.y && v.r === L.r; });
  const sub = SUBJ.map(([, name, short], i) => { const vals = peers.map(p => LV(p, lv).sub[i].avg);
    return { name, short, v: L.sub[i].avg, cr: L.sub[i].cr, min: Math.min(...vals), max: Math.max(...vals), mean: r2(vals.reduce((a, b) => a + b, 0) / vals.length) }; });
  const gs = peers.map(p => LV(p, lv).g).sort((a, b) => a - b), q1 = quantile(gs, .25), med = quantile(gs, .5), q3 = quantile(gs, .75);
  const q = { q1, med, q3, min: gs[0], max: gs[gs.length - 1], n: gs.length, label: L.g > q3 ? "Q4" : L.g > med ? "Q3" : L.g > q1 ? "Q2" : "Q1" };
  const rank = [...peers].sort((a, b) => LV(b, lv).g - LV(a, lv).g).findIndex(x => x.id === s.id) + 1;
  return { lv, L, peers, enough: peers.length >= MIN_PEER, sub, q, rank,
    strengths: [...sub].sort((a, b) => b.v - a.v).slice(0, 3), weak: [...sub].sort((a, b) => a.v - b.v).slice(0, 3),
    above: sub.filter(x => x.v > x.mean).length, below: sub.filter(x => x.v <= x.mean).map(x => x.name) };
}
function buildModel(ALL, s) {
  const m3 = levelModel(ALL, s, 3), m6 = levelModel(ALL, s, 6);
  const growth = SUBJ.map(([, name, short], i) => ({ name, short, m3: m3.sub[i].v, m6: m6.sub[i].v, d: r2(m6.sub[i].v - m3.sub[i].v) }));
  const special = ["EIS", "SMT", "สสวท."].includes(s.p3), stem = ["วิทยาศาสตร์ คณิตศาสตร์", "สสวท."].includes(s.p6);
  return { s, m3, m6, growth, topGrowth: [...growth].sort((a, b) => b.d - a.d).slice(0, 4), gd: r2(s.g6 - s.g3),
    improved: growth.filter(x => x.d > 0).length, avgD: r2(growth.reduce((a, x) => a + x.d, 0) / 8), path: !special ? "neutral" : stem ? "stayed" : "switched" };
}
const pathInfo = m => m.path === "stayed" ? { label: "อยู่แผนเดิม", color: "#2D6A4F", note: `ยังอยู่ในกลุ่มแผนวิทย์-คณิต จาก ${m.s.p3} → ${m.s.p6}` }
  : m.path === "switched" ? { label: "ย้ายแผน", color: "#C28E0E", note: `จาก ${m.s.p3} → ${m.s.p6} (ย้ายออกจากกลุ่มแผนวิทย์-คณิต)` }
  : { label: "ไม่มีแผนที่ต้องเทียบ", color: "#2D6A4F", note: `มาจาก ${m.s.p3} (แผนทั่วไป) ซึ่งไม่มีแผนคู่เทียบโดยตรงใน ม.6` };

// ----- เรขาคณิต Radar / Bar (ใช้ทั้ง SVG และ canvas) -----
const RAD = { cx: 160, cy: 155, r: 118 };
const radarPt = (v, i, ex = 0) => { const a = (-90 + i * 45) * Math.PI / 180, r = v / 4 * RAD.r + ex; return [RAD.cx + r * Math.cos(a), RAD.cy + r * Math.sin(a)]; };
const radarAnchor = i => { const c = Math.cos((-90 + i * 45) * Math.PI / 180); return c > .3 ? "start" : c < -.3 ? "end" : "middle"; };
function radarValEx(series, si, i) {          // ตำแหน่งตัวเลขบนเรดาร์ ไม่ให้ซ้อนกัน/ไม่ชนชื่อวิชา
  if (series.length === 1) return -12;
  const a = series[0].vals[i], b = series[1].vals[i], up = b > a, nearTop = Math.max(a, b) > 3.6;
  let ex = si === 0 ? (up ? -13 : 12) : (up ? 12 : -13);
  if (nearTop && ex > 0) ex = -13;                                    // ใกล้ขอบนอก: ย้ายเข้าด้านใน
  if (nearTop && ex < 0 && Math.abs(a - b) < 0.3) ex = si === 0 ? -13 : -25;   // ซ้อนกัน: เรียงลงด้านใน
  return ex;
}
const barLabelY = (series, si, gi, b) => b.y - 3 - (series.length === 2 && si === 1 && Math.abs(series[1].vals[gi] - series[0].vals[gi]) < .25 ? 8 : 0);
const BAR = { base: 150, U: (150 - 37.5) / 4, groupW: 37, start: 6 };
function barRect(n, si, gi, v) { const w = n === 1 ? 22 : 12, x = BAR.start + gi * BAR.groupW + (n === 1 ? 6 : si * 14), h = v * BAR.U; return { x, w, h, y: BAR.base - h }; }
