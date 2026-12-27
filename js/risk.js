requireRole(["teacher"]);
const ALL = parseData(), main = shell("school");
const P = urlParams(), years = [...new Set(ALL.map(s => s.c6))].sort((a, b) => b - a);
let year = P.get("year") || "all", cat = CATS.some(c => c[0] === P.get("cat")) ? P.get("cat") : "high";
if (year !== "all" && !years.includes(+year)) year = "all";

main.innerHTML = `<p><a href="school.html">← กลับภาพรวมโรงเรียน</a></p><h1>บอร์ดนักเรียนตามหมวดหมู่</h1>
  <div class="card toolbar"><label for="yr">ปีการศึกษา</label>
    <select id="yr"><option value="all">ทุกปีการศึกษา</option>${years.map(y => `<option value="${y}">${yearBE(y)}</option>`).join("")}</select>
    <label for="cat">หมวดหมู่</label><select id="cat">${CATS.map(c => `<option value="${c[0]}">${c[1]}</option>`).join("")}</select></div>
  <p class="hint">เกณฑ์ ม.3: GPAX &lt; 2.00 = น่าเป็นห่วง, &lt; 2.50 = เฝ้าระวัง · เกณฑ์ ม.6: เหมือน ม.3 และนับเป็น "เฝ้าระวัง" หากลดลง ≥ 0.30 จาก ม.3 · คลิกแถวเพื่อเปิดโปรไฟล์</p>
  <div id="out"></div>`;
document.getElementById("yr").value = year; document.getElementById("cat").value = cat;

function table(lv) {
  const list = ALL.filter(s => (year === "all" || LV(s, lv).y === +year) && riskOf(s, lv) === cat)
    .sort((a, b) => cat === "ok" ? LV(b, lv).g - LV(a, lv).g : LV(a, lv).g - LV(b, lv).g);
  const all = year === "all", cn = CATS.find(c => c[0] === cat)[1];
  const head = `<th>ลำดับ</th><th>รหัส</th><th>ห้อง</th>${all ? "<th>ปีการศึกษา</th>" : ""}${lv === 6 ? "<th>GPAX ม.3</th><th>GPAX ม.6</th><th>เปลี่ยนแปลง</th>" : "<th>GPAX ม.3</th>"}<th>เหตุผล</th><th>สถานะ</th>`;
  const rows = list.map((s, i) => { const v = LV(s, lv);
    return `<tr class="click" data-id="${s.id}"><td>${i + 1}</td><td><b>${s.id}</b></td><td>ห้อง ${v.r}</td>${all ? `<td>${yearBE(v.y)}</td>` : ""}${lv === 6 ? `<td>${fmt(s.g3)}</td><td><b>${fmt(s.g6)}</b></td><td>${delta(s.g6 - s.g3)}</td>` : `<td><b>${fmt(s.g3)}</b></td>`}<td>${reasonOf(s, lv)}</td><td>${badgeK(cat)}</td></tr>`; }).join("");
  return `<div class="card"><h2>ชั้นมัธยมศึกษาปีที่ ${lv} · ${cn} <span class="qov-n">(${list.length} คน)</span></h2>
    ${list.length ? `<div class="tablewrap tall"><table><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>` : `<p class="hint">ไม่มีนักเรียนในหมวดนี้</p>`}</div>`;
}
function draw() { document.getElementById("out").innerHTML = table(3) + table(6); saveParams({ year, cat }); }
document.getElementById("yr").onchange = e => { year = e.target.value; draw(); };
document.getElementById("cat").onchange = e => { cat = e.target.value; draw(); };
document.getElementById("out").addEventListener("click", e => { const r = e.target.closest("[data-id]"); if (r) location.href = `student.html?id=${r.dataset.id}&back=1`; });
draw();
