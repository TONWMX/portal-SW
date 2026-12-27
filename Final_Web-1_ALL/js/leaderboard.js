requireRole(["teacher"]);
const ALL = parseData(), main = shell("leaderboard");
const P = urlParams(), years = [...new Set(ALL.map(s => s.c6))].sort((a, b) => b - a);
let year = years.includes(+P.get("year")) ? +P.get("year") : years[0], lv = P.get("lv") === "3" ? 3 : 6,
    room = P.get("room") || "all", cat = CATS.some(c => c[0] === P.get("cat")) ? P.get("cat") : "all", q = "";
const roomsOf = () => [...new Set(ALL.filter(s => LV(s, lv).y === year).map(s => LV(s, lv).r))].sort((a, b) => a - b);
if (room !== "all" && !roomsOf().includes(+room)) room = "all";

main.innerHTML = `<h1>อันดับนักเรียน · Leader Board</h1>
  <div class="card toolbar">
    <label for="yr">ปีการศึกษา</label><select id="yr">${years.map(y => `<option value="${y}">${yearBE(y)}</option>`).join("")}</select>
    <label for="lv">ระดับชั้น</label><select id="lv"><option value="3">ม.3</option><option value="6">ม.6</option></select>
    <label for="room">ห้อง</label><select id="room"></select>
    <label for="cat">หมวดหมู่</label><select id="cat"><option value="all">ทั้งหมด</option>${CATS.map(c => `<option value="${c[0]}">${c[1]}</option>`).join("")}</select>
    <input id="q" placeholder="ค้นหารหัสนักเรียน" style="min-width:160px"></div>
  <div id="out"></div>`;
const $ = id => document.getElementById(id);
function fillRooms() { $("room").innerHTML = `<option value="all">ทั้งหมด</option>` + roomsOf().map(r => `<option value="${r}">ห้อง ${r}</option>`).join(""); $("room").value = room; }
$("yr").value = year; $("lv").value = lv; $("cat").value = cat; fillRooms();

function draw() {
  const scope = ALL.filter(s => LV(s, lv).y === year && (room === "all" || LV(s, lv).r === +room)).sort((a, b) => LV(b, lv).g - LV(a, lv).g);
  const rank = new Map(); scope.forEach((s, i) => rank.set(s.id, i > 0 && LV(s, lv).g === LV(scope[i - 1], lv).g ? rank.get(scope[i - 1].id) : i + 1));
  const cnt = k => scope.filter(s => riskOf(s, lv) === k).length;
  const list = scope.filter(s => (cat === "all" || riskOf(s, lv) === cat) && (!q || s.id.includes(q)));
  const pod = [list[1], list[0], list[2]].map((s, i) => !s ? "" : `<div class="pod r${[2, 1, 3][i]}" data-id="${s.id}"><div class="n">${rank.get(s.id)}</div><div class="pid">${s.id}</div><div class="pg">${fmt(LV(s, lv).g)}</div><div class="hint" style="margin:0">ห้อง ${LV(s, lv).r}</div></div>`).join("");
  const head = `<th>อันดับ</th><th>รหัส</th><th>ห้อง</th>${lv === 6 ? "<th>GPAX ม.3</th><th>GPAX ม.6</th><th>เปลี่ยนแปลง</th>" : "<th>GPAX ม.3</th>"}<th>สถานะ</th>`;
  const rows = list.map(s => `<tr class="click" data-id="${s.id}"><td><b>${rank.get(s.id)}</b></td><td><b>${s.id}</b></td><td>ห้อง ${LV(s, lv).r}</td>${lv === 6 ? `<td>${fmt(s.g3)}</td><td><b>${fmt(s.g6)}</b></td><td>${delta(s.g6 - s.g3)}</td>` : `<td><b>${fmt(s.g3)}</b></td>`}<td>${badgeK(riskOf(s, lv))}</td></tr>`).join("");
  $("out").innerHTML = `<p class="hint">ม.${lv} · ปีการศึกษา ${yearBE(year)} · ${room === "all" ? "ทุกห้อง" : "ห้อง " + room} — ทั้งหมด ${scope.length} คน (ปกติ ${cnt("ok")} · เฝ้าระวัง ${cnt("watch")} · น่าเป็นห่วง ${cnt("high")}) · อันดับคิดจาก GPAX ภายในกลุ่มที่เลือก</p>
    ${list.length ? `<div class="podium">${pod}</div>` : ""}
    <div class="card"><h2>ตารางอันดับ <span class="qov-n">(แสดง ${list.length} คน)</span></h2>
    ${list.length ? `<div class="tablewrap tall"><table><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>` : `<p class="hint">ไม่พบนักเรียนตามเงื่อนไข</p>`}</div>`;
  saveParams({ year, lv, room, cat });
}
$("yr").onchange = e => { year = +e.target.value; room = "all"; fillRooms(); draw(); };
$("lv").onchange = e => { lv = +e.target.value; room = "all"; fillRooms(); draw(); };
$("room").onchange = e => { room = e.target.value; draw(); };
$("cat").onchange = e => { cat = e.target.value; draw(); };
$("q").oninput = e => { q = e.target.value.trim(); draw(); };
$("out").addEventListener("click", e => { const r = e.target.closest("[data-id]"); if (r) location.href = `student.html?id=${r.dataset.id}&back=1`; });
draw();
