const ALL = parseData();
let role = "student";
const root = document.getElementById("root");
function draw(err) {
  root.innerHTML = `<div class="login-wrap"><div class="card login-card">
    <img class="login-logo" src="images/saohai_logo.png" alt="โลโก้โรงเรียน">
    <div class="report-label">ระบบติดตามผลการเรียน · STUDENT PORTAL</div>
    <h1 style="text-align:center">เข้าสู่ระบบ</h1>
    <div class="tabs"><button class="${role === "student" ? "on" : ""}" data-r="student">นักเรียน</button><button class="${role === "teacher" ? "on" : ""}" data-r="teacher">คุณครู</button></div>
    <label class="field-label">${role === "student" ? "รหัสประจำตัวนักเรียน" : "ชื่อผู้ใช้ (Username)"}</label>
    <input id="u" ${role === "student" ? 'inputmode="numeric" placeholder="เช่น 29662"' : 'placeholder="username"'} autocomplete="username">
    <label class="field-label">รหัสผ่าน</label>
    <input id="p" type="password" placeholder="รหัสผ่าน" autocomplete="current-password">
    <p class="hint">${role === "student" ? "เข้าใช้ครั้งแรก? ใช้รหัสประจำตัวนักเรียนเป็นรหัสผ่านได้เลย" : "ต้นแบบ: ใช้บัญชีครูเดียวกันทุกคน"}</p>
    ${err ? `<div class="login-error">${err}</div>` : ""}
    <button class="btn" id="go" style="width:100%">เข้าสู่ระบบ</button>
    <p class="login-foot">ระบบสาธิตเพื่อการนำเสนอ</p></div></div>`;
  root.querySelectorAll(".tabs button").forEach(b => b.onclick = () => { role = b.dataset.r; draw(); });
  document.getElementById("go").onclick = submit;
  ["u", "p"].forEach(i => document.getElementById(i).onkeydown = e => { if (e.key === "Enter") submit(); });
}
function submit() {
  const u = document.getElementById("u").value.trim(), p = document.getElementById("p").value;
  if (!u || !p) return draw("กรุณากรอกข้อมูลให้ครบ");
  if (role === "teacher") {
    if (u !== TEACHER_ACCOUNT.username || p !== TEACHER_ACCOUNT.password) return draw("ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง");
    setSess({ role: "teacher", id: u }); location.href = "teacher.html";
  } else {
    const s = ALL.find(x => x.id === u);
    if (!s) return draw("ไม่พบรหัสนักเรียนนี้ในระบบ");
    if (p !== (getPw(s.id) || s.id)) return draw("รหัสผ่านไม่ถูกต้อง");
    setSess({ role: "student", id: s.id }); location.href = "student.html";
  }
}
draw();
