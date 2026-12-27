requireRole(["teacher"]);
const ALL = parseData(), main = shell("teacher"), P = urlParams();
const GDB = window.GRADE_PRED_DB || null;   // ฐานข้อมูลทำนายเกรด (Pearson)
const BANDS = [
  { t: "< 2.00", lo: 0, hi: 2, c: "#B23A3A" }, { t: "2.00–2.49", lo: 2, hi: 2.5, c: "#E8A612" },
  { t: "2.50–2.99", lo: 2.5, hi: 3, c: "#CBB35A" }, { t: "3.00–3.49", lo: 3, hi: 3.5, c: "#88B04B" },
  { t: "3.50–4.00", lo: 3.5, hi: 4.01, c: "#2D6A4F" }];
const years = [...new Set(ALL.map(s => s.c6))].sort((a, b) => b - a);
let lv = P.get("lv") === "3" ? 3 : 6, curY = years.includes(+P.get("year")) ? +P.get("year") : years[0], band = null;
const roomsOf = () => [...new Set(ALL.filter(s => LV(s, lv).y === curY).map(s => LV(s, lv).r))].sort((a, b) => a - b);
let curR = roomsOf().includes(+P.get("room")) ? +P.get("room") : roomsOf()[0];
const roomOpts = () => roomsOf().map(r => `<option value="${r}">ห้อง ${r}</option>`).join("");

main.innerHTML = `<h1>ภาพรวมผลการเรียนรายห้อง</h1>
  <div class="card toolbar"><label for="yr">ปีการศึกษา</label>
  <select id="yr">${years.map(y => `<option value="${y}">${yearBE(y)}</option>`).join("")}</select>
  <label for="lv">ระดับชั้น</label><select id="lv"><option value="3">ม.3</option><option value="6">ม.6</option></select>
  <label for="room">ห้อง</label><select id="room">${roomOpts()}</select></div>
  <div id="out"></div>`;
const $ = i => document.getElementById(i);
$("yr").value = curY; $("lv").value = lv; $("room").value = curR;
const out = $("out");

function draw() {
  const grp = ALL.filter(s => LV(s, lv).y === curY && LV(s, lv).r === curR).sort((a, b) => LV(b, lv).g - LV(a, lv).g), G = s => LV(s, lv).g;
  const n = grp.length, mean = grp.reduce((a, s) => a + G(s), 0) / n, rk = s => riskOf(s, lv);
  const cnt = BANDS.map(b => grp.filter(s => G(s) >= b.lo && G(s) < b.hi).length);
  const high = grp.filter(s => rk(s) === "high").length, watch = grp.filter(s => rk(s) === "watch").length;
  const shown = band === null ? grp : grp.filter(s => G(s) >= BANDS[band].lo && G(s) < BANDS[band].hi), mx = Math.max(...cnt, 1);
  const bars = BANDS.map((b, i) => { const h = cnt[i] / mx * 140, x = 20 + i * 96;
    return `<g class="bar ${band === i ? "sel" : ""}" data-i="${i}"><rect x="${x}" y="${170 - h}" width="72" height="${Math.max(h, 3)}" rx="7" fill="${b.c}"/>
      <text x="${x + 36}" y="${162 - h}" text-anchor="middle" class="v">${cnt[i]}</text><text x="${x + 36}" y="190" text-anchor="middle" class="l">${b.t}</text></g>`; }).join("");
  const watchList = grp.filter(s => rk(s) !== "ok");
  const predOf = s => GDB && GDB.predictions && GDB.predictions[s.id] ? GDB.predictions[s.id] : null;
  const gpaxPredBadge = s => {
    const p = predOf(s);
    if (!p) return "";
    const pg = p.pred_gpax;
    const cls = pg >= 3 ? "ok" : pg >= 2 ? "watch" : "high";
    return `<span class="badge ${cls}">${fmt(pg)}</span>`;
  };
  out.innerHTML = `
  <div class="grid">
    <div class="stat"><div class="l">จำนวนนักเรียน</div><div class="v">${n}</div></div>
    <div class="stat"><div class="l">GPAX เฉลี่ย ม.${lv}</div><div class="v">${fmt(mean)}</div></div>
    <div class="stat"><div class="l">สูงสุด / ต่ำสุด</div><div class="v" style="font-size:20px">${fmt(G(grp[0]))} / ${fmt(G(grp[n - 1]))}</div></div>
    <div class="stat warn"><div class="l">น่าเป็นห่วง</div><div class="v">${high}</div></div>
    <div class="stat gold"><div class="l">เฝ้าระวัง</div><div class="v">${watch}</div></div></div>
  <div class="card chart ${band !== null ? "has-sel" : ""}"><h2>การกระจาย GPAX ม.${lv}</h2>
    <p class="hint">คลิกแท่งกราฟเพื่อกรองรายชื่อในตาราง ${band !== null ? `· กำลังกรอง ${BANDS[band].t} <button class="chip" id="clr">ล้างตัวกรอง</button>` : ""}</p><svg viewBox="0 0 500 200">${bars}</svg></div>
  <div class="card"><h2>นักเรียนที่ควรติดตาม (${watchList.length} คน)</h2>
    <p class="hint">${lv === 6 ? "น่าเป็นห่วง = GPAX &lt; 2.00 · เฝ้าระวัง = GPAX &lt; 2.50 หรือลดลง ≥ 0.30 จาก ม.3" : "น่าเป็นห่วง = GPAX &lt; 2.00 · เฝ้าระวัง = GPAX &lt; 2.50"} · คลิกรหัสเพื่อเปิดโปรไฟล์</p>
    <div class="chips">${watchList.length ? watchList.map(s => `<span class="chip ${rk(s)}" data-id="${s.id}">${s.id} · ${fmt(G(s))}</span>`).join("") : "ไม่มีนักเรียนในกลุ่มนี้"}</div></div>
  <div class="card"><h2>ตารางจัดอันดับ ม.${lv} ${band !== null ? `(${BANDS[band].t} · ${shown.length} คน)` : ""}</h2>
    <div class="tablewrap tall"><table><thead><tr><th>อันดับ</th><th>รหัส</th>${lv === 6 ? "<th>GPAX ม.3</th><th>GPAX ม.6</th><th>เปลี่ยนแปลง</th>" : "<th>GPAX ม.3</th><th>ทำนาย GPAX ม.6</th><th>แผนแนะนำ</th>"}<th>สถานะ</th></tr></thead><tbody>
    ${shown.map(s => `<tr class="click" data-id="${s.id}"><td>${grp.indexOf(s) + 1}</td><td><b>${s.id}</b></td>${lv === 6 ? `<td>${fmt(s.g3)}</td><td><b>${fmt(s.g6)}</b></td><td>${delta(s.g6 - s.g3)}</td>` : `<td><b>${fmt(s.g3)}</b></td><td>${gpaxPredBadge(s)}</td><td style="font-size:11px;white-space:normal;min-width:120px">${predOf(s) && predOf(s).plans[0] ? predOf(s).plans[0][0] : "-"}</td>`}<td>${badgeK(rk(s))}</td></tr>`).join("")}</tbody></table></div></div>`;
  saveParams({ year: curY, lv, room: curR });
}
out.addEventListener("click", e => {
  const bar = e.target.closest(".bar"), row = e.target.closest("[data-id]");
  if (e.target.id === "clr") { band = null; draw(); }
  else if (bar) { const i = +bar.dataset.i; band = band === i ? null : i; draw(); }
  else if (row) { const dest = row.dataset.dest || 'student'; location.href = `${dest}.html?id=${row.dataset.id}&back=1&view=${lv}`; }
});
$("yr").onchange = e => { curY = +e.target.value; curR = roomsOf()[0]; band = null; $("room").innerHTML = roomOpts(); draw(); };
$("lv").onchange = e => { lv = +e.target.value; curR = roomsOf()[0]; band = null; $("room").innerHTML = roomOpts(); draw(); };
$("room").onchange = e => { curR = +e.target.value; band = null; draw(); };
draw();
