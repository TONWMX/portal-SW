// ===== ข้อมูล + ฟังก์ชันกลางที่ใช้ร่วมกันทุกหน้า =====
const SUBJ = [["ท.","ภาษาไทย","ไทย"],["ค.","คณิตศาสตร์","คณิต"],["ว.","วิทยาศาสตร์","วิทย์"],["ส.","สังคมศึกษา","สังคม"],["พ.","สุขศึกษาฯ","สุขะ"],["ศ.","ศิลปะ","ศิลปะ"],["ง.","การงานอาชีพ","การงาน"],["อ.","ภาษาอังกฤษ","อังกฤษ"]];
function parseData() {
  const lines = window.CSV_TEXT.replace(/^\uFEFF/, "").trim().split(/\r?\n/);
  const h = lines[0].split(",").map(x => x.trim());
  return lines.slice(1).map(l => {
    const v = l.split(","), r = {}; h.forEach((k, i) => r[k] = v[i]);
    const n = k => +r[k] || 0;
    const sub = lv => SUBJ.map(([a]) => ({ cr: n(`${a} เรียน_${lv}`), avg: n(`${a} เฉลี่ย_${lv}`) }));
    return { id: r["รหัสนักเรียน"], r3: n("Room_No_M3"), c3: n("รุ่น_M3"), p3: r["แผนการเรียน_M3"], g3: n("GPAX_M3"),
             r6: n("Room_No_M6"), c6: n("รุ่น_M6"), p6: r["แผนการเรียน_M6"], g6: n("GPAX_M6"), s3: sub("M3"), s6: sub("M6") };
  });
}
// เกณฑ์ "น่าเป็นห่วง" (ปรับได้ที่นี่ที่เดียว)
function risk(s) {
  if (s.g6 < 2.0) return "high";                         // GPAX ม.6 ต่ำกว่า 2.00
  if (s.g6 < 2.5 || s.g6 - s.g3 <= -0.3) return "watch"; // ต่ำกว่า 2.50 หรือลดลง ≥ 0.30
  return "ok";
}
const RISK_TXT = { high: "น่าเป็นห่วง", watch: "เฝ้าระวัง", ok: "ปกติ" };
const badge = s => `<span class="badge ${risk(s)}">${RISK_TXT[risk(s)]}</span>`;
const yearBE = c => 2500 + c;   // รุ่น 66 -> ปีการศึกษา 2566
// ===== หมวดหมู่ / ระดับชั้น (ใช้ร่วมกันในหน้าบอร์ดและ Leader Board) =====
const CATS = [["ok", "ปกติ"], ["watch", "เฝ้าระวัง"], ["high", "น่าเป็นห่วง"]];
const LV = (s, lv) => lv === 3 ? { y: s.c3, r: s.r3, g: s.g3, p: s.p3, sub: s.s3 } : { y: s.c6, r: s.r6, g: s.g6, p: s.p6, sub: s.s6 };  // ปีการศึกษา/ห้อง/GPAX ตามระดับ
function riskOf(s, lv) {                      // ม.6 ใช้เกณฑ์เดิม, ม.3 ใช้ GPAX อย่างเดียว (ยังไม่มีข้อมูลก่อนหน้า)
  if (lv === 6) return risk(s);
  return s.g3 < 2 ? "high" : s.g3 < 2.5 ? "watch" : "ok";
}
const badgeK = k => `<span class="badge ${k}">${RISK_TXT[k]}</span>`;
function reasonOf(s, lv) {
  if (riskOf(s, lv) === "ok") return "-";
  const g = LV(s, lv).g, r = [];
  if (g < 2) r.push("GPAX < 2.00"); else if (g < 2.5) r.push("GPAX < 2.50");
  if (lv === 6 && s.g6 - s.g3 <= -0.3) r.push("ลดลง " + (s.g3 - s.g6).toFixed(2) + " จาก ม.3");
  return r.join(" · ");
}
const urlParams = () => new URLSearchParams(location.search);
const saveParams = o => history.replaceState(null, "", "?" + new URLSearchParams(o).toString());
const fmt = n => n.toFixed(2);
const delta = d => `<span class="${d >= 0 ? "up" : "down"}">${d >= 0 ? "▲ +" : "▼ "}${fmt(Math.abs(d))}</span>`;

// ===== บัญชีผู้ใช้ (ต้นแบบ: ครูใช้บัญชีเดียวกันทุกคน) =====
const TEACHER_ACCOUNT = { username: "admin", password: "12123" };
const getSess = () => { try { return JSON.parse(sessionStorage.getItem("te_session")); } catch (e) { return null; } };
const setSess = o => sessionStorage.setItem("te_session", JSON.stringify(o));
function requireRole(roles) {            // ถ้าไม่ได้ล็อกอิน/ผิดบทบาท -> กลับหน้าเข้าสู่ระบบ
  const s = getSess();
  if (!s || !roles.includes(s.role)) { location.replace("index.html"); throw new Error("not logged in"); }
  return s;
}
function logout() { sessionStorage.removeItem("te_session"); location.href = "index.html"; }
const getPw = id => { try { return localStorage.getItem("te_pwd_" + id); } catch (e) { return null; } };
const setPw = (id, p) => { try { localStorage.setItem("te_pwd_" + id, p); return true; } catch (e) { return false; } };

// ===== สถิติ =====
function quantile(sorted, q) {
  const pos = (sorted.length - 1) * q, b = Math.floor(pos), r = pos - b;
  return sorted[b + 1] !== undefined ? sorted[b] + r * (sorted[b + 1] - sorted[b]) : sorted[b];
}
const pct = (v, mn, mx) => mx <= mn ? 50 : (v - mn) / (mx - mn) * 100;

// ===== โครงหน้า: Header + Sidebar/Hamburger + Footer =====
function shell(active) {
  const sess = getSess() || {};
  const nav = sess.role === "teacher"
    ? [["teacher", "teacher.html", "ภาพรวมรายห้อง"], ["school", "school.html", "ภาพรวมโรงเรียน"], ["leaderboard", "leaderboard.html", "อันดับนักเรียน"], ["grade-predict", "grade-predict.html", "ทำนายเกรด ม.6"], ["saveroom", "save-room.html", "บันทึกภาพ"]]
    : [["student", "student.html", "ผลการเรียนของฉัน"], ["predict", "predict.html", "ทำนายแผนการเรียน"], ["grade-predict", "grade-predict.html", "ทำนายเกรด ม.6"], ["save", "save-image.html", "บันทึกภาพ"], ["pw", "change-password.html", "เปลี่ยนรหัสผ่าน"]];
  document.getElementById("root").innerHTML = `
  <header class="top">
    <button class="burger" id="burger" aria-label="เมนู">☰</button>
    <div class="brand"><b>ระบบติดตามผลการเรียน</b><small>${sess.role === "teacher" ? "Teacher · " + sess.id : "Student · " + (sess.id || "")}</small></div>
    <div class="school"><div class="school-name"><b>โรงเรียนเสาไห้"วิมลวิทยานุกูล"</b><small>Saohai Wimolwitthayanukul School</small></div><img src="images/saohai_logo.png" alt="โลโก้"></div>
  </header>
  <div class="layout">
    <aside class="side" id="side">${nav.map(n => `<a href="${n[1]}" class="${n[0] === active ? "active" : ""}">${n[2]}</a>`).join("")}<a href="#" id="logout">ออกจากระบบ</a></aside>
    <div class="scrim" id="scrim"></div>
    <main class="main" id="main"></main>
  </div>
  <footer class="foot">ต้นแบบ (Mockup) สำหรับการนำเสนอ · ข้อมูลเชิงพรรณนา ไม่ใช่การพยากรณ์รายบุคคล</footer>`;
  const side = document.getElementById("side"), scrim = document.getElementById("scrim");
  const t = () => {
    if (window.innerWidth >= 900) document.body.classList.toggle("collapsed");   // จอใหญ่: ยุบ/ขยายแถบข้าง
    else { side.classList.toggle("open"); scrim.classList.toggle("open"); }       // มือถือ: เลื่อนทับเนื้อหา
  };
  document.getElementById("burger").onclick = t; scrim.onclick = t;
  document.getElementById("logout").onclick = e => { e.preventDefault(); logout(); };
  return document.getElementById("main");
}
