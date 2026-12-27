requireRole(["teacher"]);
const ALL = parseData(), main = shell("school");
const years = [...new Set(ALL.map(s => s.c6))].sort((a, b) => a - b);
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const yOpts = sel => years.map(y => `<option value="${y}" ${y === sel ? "selected" : ""}>${yearBE(y)}</option>`).join("");
let from = years[0], to = years[years.length - 1], subY = to, subI = 0;

main.innerHTML = `<h1>ภาพรวมของโรงเรียน</h1>
  <div id="kpi"></div>
  <div class="card tipwrap" id="trendCard"><h2>แนวโน้มเกรดเฉลี่ย (GPAX) ของนักเรียนแต่ละปีการศึกษา</h2>
    <div class="toolbar" style="margin-bottom:10px"><label for="from">เริ่มต้น</label><select id="from">${yOpts(from)}</select>
      <label for="to">สิ้นสุด</label><select id="to">${yOpts(to)}</select></div>
    <p class="hint">วางเมาส์ (หรือแตะ) ที่จุดเพื่อดูค่าเฉลี่ยและจำนวนนักเรียน · แต่ละปีการศึกษา = นักเรียนรุ่นนั้น · แกนตั้งไม่เริ่มที่ 0 เพื่อให้เห็นความต่างชัดขึ้น</p>
    <div id="trend"></div><div class="tip"></div></div>
  <div class="card"><h2>คะแนนเฉลี่ยรายวิชา แยกตามห้อง</h2>
    <div class="toolbar"><label for="sy">ปีการศึกษา</label><select id="sy">${yOpts(subY)}</select>
      <label for="ss">วิชา</label><select id="ss">${SUBJ.map((x, i) => `<option value="${i}">${x[1]}</option>`).join("")}</select></div>
    <p class="hint" style="margin-top:8px">แต่ละแท่ง = คะแนนเฉลี่ยของนักเรียนในห้องนั้น · เส้นประทอง = ค่าเฉลี่ยทั้งระดับชั้น · สีเขียว = ไม่ต่ำกว่าค่าเฉลี่ย, สีทอง = ต่ำกว่าค่าเฉลี่ย</p></div>
  <div id="subj"></div>`;

// ---- tooltip (ใช้ร่วมกันทุกกราฟ) ----
function tipify(wrap) {
  const tip = wrap.querySelector(".tip");
  const move = e => {
    const t = e.target.closest("[data-tip]");
    if (!t) { tip.style.display = "none"; return; }
    const b = wrap.getBoundingClientRect();
    tip.innerHTML = t.dataset.tip; tip.style.display = "block";
    tip.style.left = Math.max(4, Math.min(e.clientX - b.left + 12, b.width - tip.offsetWidth - 4)) + "px";
    tip.style.top = Math.max(4, e.clientY - b.top - tip.offsetHeight - 10) + "px";
  };
  wrap.addEventListener("pointermove", move); wrap.addEventListener("pointerdown", move);
  wrap.addEventListener("pointerleave", () => tip.style.display = "none");
}

// ---- 1) กราฟเส้นแนวโน้ม + KPI ----
function drawTrend() {
  const ys = years.filter(y => y >= from && y <= to);
  const rows = ys.map(y => { const a = ALL.filter(s => s.c6 === y); return { y, n: a.length, g3: mean(a.map(s => s.g3)), g6: mean(a.map(s => s.g6)) }; });
  const all = ALL.filter(s => s.c6 >= from && s.c6 <= to), hi = all.filter(s => risk(s) === "high").length, wt = all.filter(s => risk(s) === "watch").length;
  const yrParam = from === to ? from : "all", okN = all.length - hi - wt;
  const kpi = (cat, cls, label, n) => `<a class="stat link ${cls}" href="risk.html?cat=${cat}&year=${yrParam}"><div class="l">${label}</div><div class="v">${n}<small style="font-size:13px"> (${(n / all.length * 100).toFixed(1)}%)</small></div><div class="go">คลิกเพื่อดูรายชื่อ →</div></a>`;
  document.getElementById("kpi").innerHTML = `<div class="grid">
    <div class="stat"><div class="l">นักเรียนทั้งหมด</div><div class="v">${all.length}</div></div>
    <div class="stat"><div class="l">GPAX ม.6 เฉลี่ย</div><div class="v">${fmt(mean(all.map(s => s.g6)))}</div></div>
    <div class="stat gold"><div class="l">GPAX ม.3 เฉลี่ย</div><div class="v">${fmt(mean(all.map(s => s.g3)))}</div></div>
    ${kpi("high", "warn", "น่าเป็นห่วง (ม.6)", hi)}${kpi("watch", "gold", "เฝ้าระวัง (ม.6)", wt)}${kpi("ok", "", "ปกติ (ม.6)", okN)}</div>`;
  const W = 560, H = 290, L = 50, R = 28, T = 24, B = 48, vals = rows.flatMap(r => [r.g3, r.g6]);
  const lo = Math.floor((Math.min(...vals) - .15) * 10) / 10, up = Math.ceil((Math.max(...vals) + .15) * 10) / 10;
  const X = i => rows.length === 1 ? (L + W - R) / 2 : L + i * (W - L - R) / (rows.length - 1), Y = v => T + (up - v) / (up - lo) * (H - T - B);
  const ticks = Array.from({ length: 5 }, (_, k) => lo + (up - lo) * k / 4);
  const grid = ticks.map(v => `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="#1B4332" stroke-opacity=".1"/><text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end" font-size="11" fill="#20342B" opacity=".6">${fmt(v)}</text>`).join("");
  const xl = rows.map((r, i) => `<text x="${X(i)}" y="${H - 22}" text-anchor="middle" font-size="12" font-weight="700" fill="#1B4332">${yearBE(r.y)}</text>`).join("");
  const series = (k, col, name) => {
    const line = rows.length > 1 ? `<polyline points="${rows.map((r, i) => X(i) + "," + Y(r[k])).join(" ")}" fill="none" stroke="${col}" stroke-width="3"/>` : "";
    const pts = rows.map((r, i) => {
      const other = k === "g3" ? r.g6 : r.g3, above = r[k] >= other, tip = `<b>ปีการศึกษา ${yearBE(r.y)}</b><br>${name}<br>GPAX เฉลี่ย: <b>${fmt(r[k])}</b><br>จำนวนนักเรียน: <b>${r.n}</b> คน`;
      return `<circle cx="${X(i)}" cy="${Y(r[k])}" r="6" fill="#fff" stroke="${col}" stroke-width="3"/><text x="${X(i)}" y="${Y(r[k]) + (above ? -13 : 20)}" text-anchor="middle" font-size="11" font-weight="700" fill="${col}">${fmt(r[k])}</text>
        <circle class="pt" cx="${X(i)}" cy="${Y(r[k])}" r="18" fill="transparent" data-tip="${tip}"/>`; }).join("");
    return line + pts; };
  document.getElementById("trend").innerHTML = `<svg viewBox="0 0 ${W} ${H}" class="svgc" style="max-width:640px">${grid}${xl}${series("g3", "#E8A612", "GPAX ตอน ม.3")}${series("g6", "#2D6A4F", "GPAX ม.6")}
    <rect x="${L}" y="${H - 12}" width="10" height="10" rx="2" fill="#E8A612"/><text x="${L + 14}" y="${H - 3}" font-size="11" fill="#20342B">GPAX ตอน ม.3</text>
    <rect x="${L + 120}" y="${H - 12}" width="10" height="10" rx="2" fill="#2D6A4F"/><text x="${L + 134}" y="${H - 3}" font-size="11" fill="#20342B">GPAX ม.6</text></svg>`;
}

// ---- 2) แท่งคะแนนเฉลี่ยรายวิชา แยกห้อง (ม.3 และ ม.6) ----
function roomChart(level) {
  const k = level === 3 ? "c3" : "c6", rk = level === 3 ? "r3" : "r6", sk = level === 3 ? "s3" : "s6";
  const g = ALL.filter(s => s[k] === subY), rooms = [...new Set(g.map(s => s[rk]))].sort((a, b) => a - b);
  const data = rooms.map(r => { const m = g.filter(s => s[rk] === r); return { r, n: m.length, v: mean(m.map(s => s[sk][subI].avg)) }; });
  const ov = mean(g.map(s => s[sk][subI].avg)), W = 560, H = 270, L = 40, R = 16, T = 22, B = 44, Y = v => T + (4 - v) / 4 * (H - T - B);
  const slot = (W - L - R) / data.length, bw = Math.min(34, slot * .62);
  const grid = [0, 1, 2, 3, 4].map(v => `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="#1B4332" stroke-opacity="${v ? .08 : .25}"/><text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end" font-size="10" fill="#20342B" opacity=".6">${v}</text>`).join("");
  const bars = data.map((d, i) => { const x = L + i * slot + (slot - bw) / 2, col = d.v >= ov ? "#2D6A4F" : "#E8A612";
    return `<rect x="${x}" y="${Y(d.v)}" width="${bw}" height="${Y(0) - Y(d.v)}" rx="4" fill="${col}" data-tip="<b>ม.${level} ห้อง ${d.r}</b><br>${SUBJ[subI][1]}<br>เฉลี่ย: <b>${fmt(d.v)}</b><br>นักเรียน: <b>${d.n}</b> คน"/>
      <text x="${x + bw / 2}" y="${Y(d.v) - 5}" text-anchor="middle" font-size="${data.length > 12 ? 8.5 : 10}" font-weight="700" fill="#1B4332">${fmt(d.v)}</text>
      <text x="${x + bw / 2}" y="${H - 26}" text-anchor="middle" font-size="11" fill="#20342B">${d.r}</text>`; }).join("");
  return `<div class="card tipwrap"><h2>ม.${level} · ${SUBJ[subI][1]} · ปีการศึกษา ${yearBE(subY)} <span class="qov-n">(${g.length} คน, ${rooms.length} ห้อง)</span></h2>
    <svg viewBox="0 0 ${W} ${H}" class="svgc" style="max-width:720px">${grid}${bars}
      <line x1="${L}" x2="${W - R}" y1="${Y(ov)}" y2="${Y(ov)}" stroke="#E8A612" stroke-width="2" stroke-dasharray="6 4"/><text x="${W - R}" y="${Y(ov) - 5}" text-anchor="end" font-size="10" font-weight="700" fill="#C28E0E">เฉลี่ยทั้งระดับ ${fmt(ov)}</text>
      <text x="${(L + W - R) / 2}" y="${H - 6}" text-anchor="middle" font-size="11" fill="#20342B" opacity=".6">ห้อง</text></svg><div class="tip"></div></div>`;
}
function drawSubj() { const el = document.getElementById("subj"); el.innerHTML = roomChart(3) + roomChart(6); el.querySelectorAll(".tipwrap").forEach(tipify); }

// ---- events ----
tipify(document.getElementById("trendCard"));
document.getElementById("from").onchange = e => { from = +e.target.value; if (from > to) { to = from; document.getElementById("to").value = to; } drawTrend(); };
document.getElementById("to").onchange = e => { to = +e.target.value; if (to < from) { from = to; document.getElementById("from").value = from; } drawTrend(); };
document.getElementById("sy").onchange = e => { subY = +e.target.value; drawSubj(); };
document.getElementById("ss").onchange = e => { subI = +e.target.value; drawSubj(); };
drawTrend(); drawSubj();
