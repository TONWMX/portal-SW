const sess = requireRole(["student"]), main = shell("pw");
main.innerHTML = `<div class="card center"><h2>🔑 เปลี่ยนรหัสผ่าน</h2>
  <input id="o" type="password" placeholder="รหัสผ่านเดิม"><input id="n" type="password" placeholder="รหัสผ่านใหม่"><input id="c" type="password" placeholder="ยืนยันรหัสผ่านใหม่">
  <div id="msg"></div><button class="btn" id="save" style="width:100%">บันทึกรหัสผ่านใหม่</button></div>`;
document.getElementById("save").onclick = () => {
  const o = o_.value, n = n_.value, c = c_.value, msg = document.getElementById("msg");
  const show = (t, ok) => msg.innerHTML = `<div class="${ok ? "login-ok" : "login-error"}">${t}</div>`;
  if (!o || !n || !c) return show("กรุณากรอกให้ครบทุกช่อง");
  if (n !== c) return show("รหัสผ่านใหม่ทั้งสองช่องไม่ตรงกัน");
  if (o !== (getPw(sess.id) || sess.id)) return show("รหัสผ่านเดิมไม่ถูกต้อง");
  setPw(sess.id, n); show("เปลี่ยนรหัสผ่านสำเร็จ 🎉", true);
};
const o_ = document.getElementById("o"), n_ = document.getElementById("n"), c_ = document.getElementById("c");
