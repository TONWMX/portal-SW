// ===== สร้างภาพรายงาน PNG ขนาด Story 1080×1920 (วาดด้วย canvas ล้วน ไม่พึ่งไลบรารี) =====
const FT = (w, s, f = "Sarabun") => `${w} ${s}px '${f}', sans-serif`;
const loadImg = src => new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function wrapText(ctx, text, x, y, maxW, lh) {           // ตัดบรรทัดด้วย Intl.Segmenter เพราะภาษาไทยไม่มีช่องว่าง
  const parts = typeof Intl !== "undefined" && Intl.Segmenter ? [...new Intl.Segmenter("th", { granularity: "word" }).segment(text)].map(p => p.segment) : text.split(/(?<= )/);
  let line = "";
  for (const w of parts) { if (line && ctx.measureText(line + w).width > maxW) { ctx.fillText(line.trim(), x, y); y += lh; line = w; } else line += w; }
  if (line.trim()) { ctx.fillText(line.trim(), x, y); y += lh; }
  return y;
}
async function makeFrame(label, title) {
  try { await Promise.all(["400 16px Sarabun", "500 16px Sarabun", "600 16px Sarabun", "700 16px Sarabun", "700 16px Kanit", "800 16px Kanit"].map(f => document.fonts.load(f))); await document.fonts.ready; } catch (e) {}
  const logo = await loadImg("images/saohai_logo.png");
  const W = 1080, H = 1920, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const ctx = cv.getContext("2d"), bx = 50, by = 50, bw = W - 100, bh = 260;
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#FFFDF3"); g.addColorStop(1, "#ECF6EE"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#fff"; rr(ctx, bx, by, bw, H - 100, 30); ctx.fill();
  ctx.save(); rr(ctx, bx, by, bw, bh, 30); ctx.clip();
  const bg = ctx.createLinearGradient(bx, by, bx + bw, by + bh); bg.addColorStop(0, "#1B4332"); bg.addColorStop(1, "#2D6A4F"); ctx.fillStyle = bg; ctx.fillRect(bx, by, bw, bh); ctx.restore();
  ctx.fillStyle = "rgba(255,255,255,.75)"; ctx.font = FT(700, 16); ctx.fillText("STUDENT PORTAL", bx + 45, by + 48);
  ctx.fillStyle = "#fff"; ctx.font = FT(800, 30, "Kanit"); ctx.fillText("ระบบติดตามผลการเรียน", bx + 45, by + 88);
  ctx.textAlign = "right"; ctx.font = FT(700, 22, "Kanit"); ctx.fillText('โรงเรียนเสาไห้"วิมลวิทยานุกูล"', bx + bw - 110, by + 48);
  ctx.fillStyle = "rgba(255,255,255,.75)"; ctx.font = FT(500, 15); ctx.fillText("Saohai Wimolwitthayanukul School", bx + bw - 110, by + 72); ctx.textAlign = "left";
  const cx = bx + bw - 55, cy = by + 55, r = 38;
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.closePath(); ctx.fillStyle = "#fff"; ctx.fill(); ctx.clip(); if (logo) ctx.drawImage(logo, cx - r, cy - r, r * 2, r * 2); ctx.restore();
  ctx.fillStyle = "#E8A612"; ctx.font = FT(700, 15); ctx.fillText(label, bx + 45, by + bh - 100);
  ctx.fillStyle = "#fff"; ctx.font = FT(800, 34, "Kanit"); ctx.fillText(title, bx + 45, by + bh - 55);
  ctx.font = FT(400, 15); ctx.fillStyle = "rgba(32,52,43,.5)"; ctx.fillText("ข้อมูลนี้เป็นการสำรวจเชิงพรรณนา ไม่ใช่การพยากรณ์รายบุคคล", bx + 45, H - 70);
  return { cv, ctx, W, H, bx, by, bw, bh };
}
const head = (ctx, t, x, y) => { ctx.textAlign = "left"; ctx.font = FT(700, 22, "Kanit"); ctx.fillStyle = "#1B4332"; ctx.fillText(t, x, y); };

// ----- กราฟบน canvas -----
function cvRadar(ctx, ox, oy, series) {
  const path = pts => { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(ox + p[0], oy + p[1]) : ctx.moveTo(ox + p[0], oy + p[1])); ctx.closePath(); };
  ctx.lineWidth = 1; ctx.strokeStyle = "rgba(27,67,50,.10)"; [1, 2, 3, 4].forEach(k => { path(SUBJ.map((_, i) => radarPt(k, i))); ctx.stroke(); });
  ctx.strokeStyle = "rgba(27,67,50,.12)"; SUBJ.forEach((_, i) => { const p = radarPt(4, i); ctx.beginPath(); ctx.moveTo(ox + RAD.cx, oy + RAD.cy); ctx.lineTo(ox + p[0], oy + p[1]); ctx.stroke(); });
  series.forEach(se => { path(se.vals.map((v, i) => radarPt(v, i))); ctx.globalAlpha = .3; ctx.fillStyle = SER[se.lv].stroke; ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = SER[se.lv].stroke; ctx.lineWidth = 2; ctx.stroke(); });
  ctx.fillStyle = "#1B4332"; ctx.font = FT(600, 12);
  SUBJ.forEach((x, i) => { const p = radarPt(4, i, 22), a = radarAnchor(i); ctx.textAlign = a === "start" ? "left" : a === "end" ? "right" : "center"; ctx.fillText(x[2], ox + p[0], oy + p[1] + 4); });
  ctx.textAlign = "center"; ctx.font = FT(700, 9);
  series.forEach((se, si) => se.vals.forEach((v, i) => { const p = radarPt(v, i, radarValEx(series, si, i)); ctx.fillStyle = SER[se.lv].txt; ctx.fillText(fmt(v), ox + p[0], oy + p[1] + 3); }));
  ctx.textAlign = "left";
}
function cvBars(ctx, ox, oy, series) {
  const n = series.length; ctx.lineWidth = 1;
  [150, 112.5, 75, 37.5].forEach((y, k) => { ctx.beginPath(); ctx.moveTo(ox, oy + y); ctx.lineTo(ox + 300, oy + y); ctx.strokeStyle = k ? "rgba(27,67,50,.08)" : "rgba(27,67,50,.14)"; ctx.stroke(); });
  ctx.textAlign = "center";
  SUBJ.forEach((x, gi) => { series.forEach((se, si) => { const b = barRect(n, si, gi, se.vals[gi]); ctx.fillStyle = SER[se.lv].bar; ctx.fillRect(ox + b.x, oy + b.y, b.w, b.h);
      ctx.font = FT(700, 7); ctx.fillStyle = SER[se.lv].txt; ctx.fillText(fmt(se.vals[gi]), ox + b.x + b.w / 2, oy + barLabelY(series, si, gi, b) - 1); });
    ctx.font = FT(500, 9); ctx.fillStyle = "rgba(27,67,50,.75)"; ctx.fillText(x[2], ox + BAR.start + gi * BAR.groupW + 13, oy + 166); });
  ctx.textAlign = "left"; const lx = n === 2 ? 70 : 110;
  series.forEach((se, k) => { ctx.fillStyle = SER[se.lv].bar; ctx.fillRect(ox + lx + k * 45, oy + 181, 9, 9); ctx.fillStyle = "#1B4332"; ctx.font = FT(500, 11); ctx.fillText(SER[se.lv].name, ox + lx + 13 + k * 45, oy + 189); });
}
const scaled = (ctx, x, y, k, fn) => { ctx.save(); ctx.translate(x, y); ctx.scale(k, k); fn(); ctx.restore(); };

// ===== รายงานรายบุคคล (นักเรียน) =====
async function renderStudentReport(m, view) {
  const s = m.s, F = await makeFrame("รายงานผลการเรียนรายบุคคล · INDIVIDUAL ACADEMIC REPORT" + (view === "all" ? "" : " · ม." + view), "นักเรียนรหัส " + s.id);
  const { ctx, bx, bw } = F; let y = F.by + F.bh + 55;
  const stat = (lab, val, x, col) => { ctx.font = FT(700, 16); ctx.fillStyle = "#8A6200"; ctx.fillText(lab, x, y); ctx.font = FT(800, 58, "Kanit"); ctx.fillStyle = col; ctx.fillText(val, x, y + 62); };
  const radarBars = (series, h) => {
    head(ctx, "ภาพรวมทักษะ 8 วิชา" + (series.length === 2 ? " (ม.3 vs ม.6)" : " (ม." + view + ")"), bx + 45, y); y += 30;
    scaled(ctx, bx + (bw - 400) / 2, y, 1.25, () => cvRadar(ctx, 0, 0, series)); y += 312 * 1.25 + 35;
    head(ctx, "กราฟแท่งเปรียบเทียบทุกวิชา", bx + 45, y); y += 30;
    scaled(ctx, bx + (bw - 375) / 2, y, 1.25, () => cvBars(ctx, 0, 0, series)); y += 195 * 1.25 + 40;
  };
  const insight = txt => { head(ctx, "สรุปเชิงพรรณนา", bx + 45, y); y += 32; ctx.font = FT(500, 19); ctx.fillStyle = "#20342B"; wrapText(ctx, txt, bx + 70, y, bw - 90, 28); };

  if (view === "all") {
    ctx.font = FT(600, 20); ctx.fillStyle = "#20342B"; ctx.fillText(s.p3 + "   →   " + s.p6, bx + 45, y); y += 60;
    stat("GPAX ม.3", fmt(s.g3), bx + 45, "#C28E0E"); ctx.font = FT(700, 16); ctx.fillStyle = "#8A6200"; ctx.fillText("GPAX ปัจจุบัน", bx + 340, y);
    ctx.font = FT(800, 58, "Kanit"); ctx.fillStyle = "#1B4332"; ctx.fillText(fmt(s.g6), bx + 340, y + 62);
    ctx.font = FT(700, 18); ctx.fillStyle = m.gd >= 0 ? "#2D6A4F" : "#B23A3A"; ctx.fillText((m.gd >= 0 ? "▲ +" : "▼ ") + fmt(Math.abs(m.gd)), bx + 660, y + 62); y += 122;
    radarBars([{ lv: 3, vals: m.m3.sub.map(x => x.v) }, { lv: 6, vals: m.m6.sub.map(x => x.v) }]);
    head(ctx, "วิชาที่เปลี่ยนแปลงมากสุด (ม.6 − ม.3)", bx + 45, y); y += 25;
    const gMax = Math.max(...m.topGrowth.map(x => Math.abs(x.d))) || 1, GC = ["#E8A612", "#2D6A4F", "#88B04B", "#CBB35A"], gw = bw - 90;
    m.topGrowth.forEach((d, i) => { const ry = y + i * 40; ctx.font = FT(700, 15, "Kanit"); ctx.fillStyle = "#1B4332"; ctx.fillText(d.short, bx + 45, ry + 18);
      const x0 = bx + 45 + 90, w0 = gw - 90 - 75; ctx.fillStyle = "rgba(27,67,50,.08)"; rr(ctx, x0, ry + 3, w0, 15, 7); ctx.fill();
      ctx.fillStyle = GC[i]; rr(ctx, x0, ry + 3, Math.max(10, Math.abs(d.d) / gMax * w0), 15, 7); ctx.fill();
      ctx.textAlign = "right"; ctx.fillStyle = "#2D6A4F"; ctx.fillText((d.d >= 0 ? "+" : "") + fmt(d.d), bx + 45 + gw, ry + 16); ctx.textAlign = "left"; });
    y += m.topGrowth.length * 40 + 30;
    const pi = pathInfo(m); head(ctx, "เส้นทางการเรียน", bx + 45, y); y += 34; ctx.font = FT(700, 18); ctx.fillStyle = pi.color; ctx.fillText(pi.label, bx + 70, y); y += 28;
    ctx.font = FT(500, 18); ctx.fillStyle = "#20342B"; y = wrapText(ctx, pi.note, bx + 70, y, bw - 90, 26) + 28;
    const both = m.m3.enough && m.m6.enough;
    insight(`GPAX เปลี่ยนจาก ${fmt(s.g3)} → ${fmt(s.g6)}${both ? ` เทียบเพื่อนร่วมห้อง ขยับจาก ${m.m3.q.label} สู่ ${m.m6.q.label}` : ""} จุดแข็งคือ ${m.m6.strengths[0].name} วิชาที่เปลี่ยนแปลงเร็วสุดคือ ${m.topGrowth[0].name} (${m.topGrowth[0].d >= 0 ? "+" : ""}${fmt(m.topGrowth[0].d)})`);
  } else {
    const M = view === "3" ? m.m3 : m.m6, L = M.L, col = view === "3" ? "#C28E0E" : "#1B4332";
    ctx.font = FT(600, 20); ctx.fillStyle = "#20342B"; ctx.fillText(`ห้อง ${L.r} · รุ่น ${L.y} · ${L.p}`, bx + 45, y); y += 60;
    stat("GPAX ม." + view, fmt(L.g), bx + 45, col);
    ctx.font = FT(700, 16); ctx.fillStyle = "#8A6200"; ctx.fillText("อันดับในห้อง", bx + 340, y); ctx.font = FT(800, 58, "Kanit"); ctx.fillStyle = "#1B4332"; ctx.fillText(M.rank + " / " + M.peers.length, bx + 340, y + 62);
    ctx.font = FT(700, 16); ctx.fillStyle = "#8A6200"; ctx.fillText("Quartile", bx + 720, y); ctx.font = FT(800, 58, "Kanit"); ctx.fillStyle = "#1B4332"; ctx.fillText(M.enough ? M.q.label : "-", bx + 720, y + 62); y += 122;
    radarBars([{ lv: +view, vals: M.sub.map(x => x.v) }]);
    head(ctx, "จุดแข็ง / จุดที่ควรพัฒนา", bx + 45, y); y += 18;
    [[M.strengths, "#E7F5EA", "#1B4332", bx + 45], [M.weak, "#FFF6DA", "#8A6200", bx + 45 + (bw - 90) / 2 + 10]].forEach(([list, bgc, fg, x0]) => list.forEach((it, i) => {
      const w = (bw - 90) / 2 - 10, ry = y + i * 50; ctx.fillStyle = bgc; rr(ctx, x0, ry, w, 40, 10); ctx.fill(); ctx.fillStyle = fg; ctx.font = FT(600, 18); ctx.fillText(it.name, x0 + 16, ry + 26);
      ctx.textAlign = "right"; ctx.fillText(fmt(it.v), x0 + w - 16, ry + 26); ctx.textAlign = "left"; })); y += 3 * 50 + 40;
    insight(`GPAX ม.${view} คือ ${fmt(L.g)} อันดับที่ ${M.rank} จาก ${M.peers.length} คนในห้อง${M.enough ? ` (${M.q.label})` : ""} จุดแข็งคือ ${M.strengths[0].name} วิชาที่ควรพัฒนาก่อนคือ ${M.weak[0].name} (${fmt(M.weak[0].v)})`);
  }
  return F.cv;
}

// ===== รายงานระดับห้อง/ระดับชั้น (ครู) =====
function vBars(ctx, x, y, w, h, items, max, dec = 2) {
  ctx.lineWidth = 1; ctx.strokeStyle = "rgba(27,67,50,.2)"; ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x + w, y + h); ctx.stroke();
  const slot = w / items.length, bw = Math.min(70, slot * .62); ctx.textAlign = "center";
  items.forEach((it, i) => { const bh = max ? it.value / max * h : 0, cx = x + i * slot + slot / 2;
    ctx.fillStyle = it.color; if (bh < 8) ctx.fillRect(cx - bw / 2, y + h - Math.max(bh, 2), bw, Math.max(bh, 2)); else { rr(ctx, cx - bw / 2, y + h - bh, bw, bh, 6); ctx.fill(); }
    ctx.fillStyle = "#1B4332"; ctx.font = FT(700, items.length > 6 ? 15 : 20, "Kanit"); ctx.fillText(it.value.toFixed(dec), cx, y + h - bh - 8);
    ctx.fillStyle = "rgba(32,52,43,.8)"; ctx.font = FT(500, items.length > 6 ? 15 : 17); ctx.fillText(it.label, cx, y + h + 24); });
  ctx.textAlign = "left";
}
function levelBlock(ctx, F, y, L, k) {
  const { bx, bw } = F, x = bx + 45, w = bw - 90, C = { ok: "#2D6A4F", watch: "#C28E0E", high: "#B23A3A" };
  head(ctx, `ชั้นมัธยมศึกษาปีที่ ${L.lv} · ${L.n} คน`, x, y); y += 22 * k + 16;
  [["GPAX เฉลี่ย", L.mean.toFixed(2)], ["สูงสุด", L.max.toFixed(2)], ["ต่ำสุด", L.min.toFixed(2)]].forEach((t, i) => { const px = x + i * (w / 3);
    ctx.font = FT(700, 15); ctx.fillStyle = "#8A6200"; ctx.fillText(t[0], px, y); ctx.font = FT(800, 46, "Kanit"); ctx.fillStyle = "#1B4332"; ctx.fillText(t[1], px, y + 50); });
  y += 78 * k + 14;
  [["ok", "ปกติ", "#E7F5EA"], ["watch", "เฝ้าระวัง", "#FFF6DA"], ["high", "น่าเป็นห่วง", "#FBE9E9"]].forEach((t, i) => { const px = x + i * (w / 3), bwid = w / 3 - 14;
    ctx.fillStyle = t[2]; rr(ctx, px, y, bwid, 70, 14); ctx.fill(); ctx.fillStyle = C[t[0]]; ctx.font = FT(700, 16); ctx.fillText(t[1], px + 16, y + 28);
    ctx.font = FT(800, 30, "Kanit"); ctx.fillText(L.risk[t[0]] + " คน", px + 16, y + 58); });
  y += 70 + 40 * k;
  head(ctx, "การกระจาย GPAX (จำนวนนักเรียน)", x, y); y += 24 * k + 14;
  const hh = 100 * k + 20; vBars(ctx, x, y, w, hh, GBANDS.map((b, i) => ({ label: b.t, value: L.counts[i], color: b.c })), Math.max(...L.counts, 1), 0); y += hh + 56 * k + 20;
  head(ctx, "คะแนนเฉลี่ยรายวิชา (เต็ม 4.00)", x, y); y += 24 * k + 14;
  const h2 = 110 * k + 20; vBars(ctx, x, y, w, h2, SUBJ.map((s, i) => ({ label: s[2], value: L.subj[i], color: L.subj[i] >= L.mean ? "#2D6A4F" : "#E8A612" })), 4); y += h2 + 56 * k;
  return y;
}
async function renderScopeReport(info) {
  const F = await makeFrame("รายงานผลการเรียนระดับห้อง · CLASS ACADEMIC REPORT", info.title), { ctx, bx, bw } = F; let y = F.by + F.bh + 50;
  ctx.font = FT(600, 20); ctx.fillStyle = "#20342B"; ctx.fillText(info.scope, bx + 45, y); y += 40;
  if (info.levels.length === 2) { const d = info.levels[1].mean - info.levels[0].mean; ctx.font = FT(700, 18); ctx.fillStyle = d >= 0 ? "#2D6A4F" : "#B23A3A";
    ctx.fillText(`GPAX เฉลี่ย ม.3 → ม.6: ${info.levels[0].mean.toFixed(2)} → ${info.levels[1].mean.toFixed(2)} (${d >= 0 ? "+" : ""}${d.toFixed(2)})`, bx + 45, y); y += 44; }
  info.levels.forEach(L => { y = levelBlock(ctx, F, y, L, info.levels.length === 1 ? 1.9 : 0.84) + (info.levels.length === 1 ? 24 : 44); });
  return F.cv;
}
