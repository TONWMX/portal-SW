requireRole(["teacher"]);
const ALL = parseData(), main = shell("saveroom"), P = urlParams();
const years = [...new Set(ALL.map(s => s.c6))].sort((a, b) => b - a), mean = a => a.reduce((x, y) => x + y, 0) / a.length;
let year = years.includes(+P.get("year")) ? +P.get("year") : years[0], view = ["all", "3", "6"].includes(P.get("view")) ? P.get("view") : "all", room = "all";
main.innerHTML = `<h1>บันทึกภาพรายงานระดับห้อง</h1>
  <div class="card toolbar"><label for="yr">ปีการศึกษา</label><select id="yr">${years.map(y => `<option value="${y}">${yearBE(y)}</option>`).join("")}</select>
    <label for="view">ระดับชั้น</label><select id="view">${VIEWS.map(v => `<option value="${v[0]}">${v[1]}</option>`).join("")}</select>
    <label for="room">ห้อง</label><select id="room"></select><button class="btn" id="dl" disabled>ดาวน์โหลดภาพ PNG</button></div>
  <div class="card"><p class="hint" id="st">ภาพขนาด 1080 × 1920 (สัดส่วน Story 9:16) · แสดงเฉพาะสถิติรวม ไม่มีรหัสนักเรียน</p><div id="prev"></div></div>`;
const $ = i => document.getElementById(i);
const roomsOf = () => [...new Set(ALL.filter(s => LV(s, +view).y === year).map(s => LV(s, +view).r))].sort((a, b) => a - b);
function fillRoom() { const all = view === "all"; if (!all && room !== "all" && !roomsOf().includes(+room)) room = "all";
  $("room").innerHTML = `<option value="all">ทุกห้อง</option>` + (all ? "" : roomsOf().map(r => `<option value="${r}">ห้อง ${r}</option>`).join("")); $("room").value = all ? "all" : room; $("room").disabled = all; if (all) room = "all"; }
$("yr").value = year; $("view").value = view; fillRoom();
function levelInfo(lv) {
  const g = ALL.filter(s => LV(s, lv).y === year && (room === "all" || LV(s, lv).r === +room)), gp = g.map(s => LV(s, lv).g);
  return { lv, n: g.length, mean: mean(gp), min: Math.min(...gp), max: Math.max(...gp),
    counts: GBANDS.map(b => g.filter(s => LV(s, lv).g >= b.lo && LV(s, lv).g < b.hi).length),
    risk: { ok: g.filter(s => riskOf(s, lv) === "ok").length, watch: g.filter(s => riskOf(s, lv) === "watch").length, high: g.filter(s => riskOf(s, lv) === "high").length },
    subj: SUBJ.map((_, i) => mean(g.map(s => LV(s, lv).sub[i].avg))) };
}
let url = "", token = 0;
async function make() {
  const t = ++token; $("dl").disabled = true; $("prev").innerHTML = ""; $("st").textContent = "กำลังสร้างภาพ…";
  const lvs = view === "all" ? [3, 6] : [+view];
  const cv = await renderScopeReport({ title: `ปีการศึกษา ${yearBE(year)}`, scope: `${view === "all" ? "ม.3 และ ม.6" : "ม." + view} · ${room === "all" ? "ทุกห้อง" : "ห้อง " + room}`, levels: lvs.map(levelInfo) });
  if (t !== token) return; url = cv.toDataURL("image/png");
  $("prev").innerHTML = `<img class="previewimg" src="${url}" alt="ตัวอย่างภาพรายงาน">`; $("st").textContent = "ตัวอย่างภาพ (ดาวน์โหลดแล้วจะได้ขนาดเต็ม 1080 × 1920)"; $("dl").disabled = false;
}
$("yr").onchange = e => { year = +e.target.value; room = "all"; fillRoom(); make(); };
$("view").onchange = e => { view = e.target.value; room = "all"; fillRoom(); make(); };
$("room").onchange = e => { room = e.target.value; make(); };
$("dl").onclick = () => { const a = document.createElement("a"); a.download = `class-report-${yearBE(year)}-${view === "all" ? "all" : "m" + view}-${room === "all" ? "all" : "room" + room}.png`; a.href = url; a.click(); };
make();
