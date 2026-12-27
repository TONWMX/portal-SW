const sess = requireRole(["student", "teacher"]);
const ALL = parseData(), main = shell("save");
let id = sess.role === "student" ? sess.id : urlParams().get("id"), view = getView();
main.innerHTML = `<h1>บันทึกภาพสรุปผลการเรียน</h1>
  <div class="card toolbar">
    ${sess.role === "teacher" ? `<label for="sid">รหัสนักเรียน</label><input id="sid" inputmode="numeric" placeholder="เช่น 29662" style="min-width:140px">` : ""}
    <label for="view">เลือกผลการเรียน</label><select id="view">${VIEWS.map(v => `<option value="${v[0]}">${v[1]}</option>`).join("")}</select>
    <button class="btn" id="dl" disabled>ดาวน์โหลดภาพ PNG</button></div>
  <div class="card"><p class="hint" id="st">ภาพขนาด 1080 × 1920 (สัดส่วน Story 9:16) พร้อมนำไปโพสต์หรือแชร์</p><div id="prev"></div></div>`;
const $ = i => document.getElementById(i);
$("view").value = view; if ($("sid")) $("sid").value = id || "";
let url = "", token = 0;
async function make() {
  const s = ALL.find(x => x.id === id), t = ++token; $("dl").disabled = true; $("prev").innerHTML = "";
  if (!s) { $("st").textContent = sess.role === "teacher" ? "กรอกรหัสนักเรียนเพื่อสร้างภาพ" : "ไม่พบข้อมูล"; return; }
  $("st").textContent = "กำลังสร้างภาพ…";
  const cv = await renderStudentReport(buildModel(ALL, s), view); if (t !== token) return;
  url = cv.toDataURL("image/png"); $("prev").innerHTML = `<img class="previewimg" src="${url}" alt="ตัวอย่างภาพสรุป">`;
  $("st").textContent = "ตัวอย่างภาพ (ดาวน์โหลดแล้วจะได้ขนาดเต็ม 1080 × 1920)"; $("dl").disabled = false;
}
$("view").onchange = e => { view = e.target.value; setView(view); make(); };
if ($("sid")) $("sid").onchange = e => { id = e.target.value.trim(); make(); };
$("dl").onclick = () => { const a = document.createElement("a"); a.download = `student-${id}-${view === "all" ? "all" : "m" + view}.png`; a.href = url; a.click(); };
make();
