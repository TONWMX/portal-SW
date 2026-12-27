const sess = requireRole(["student", "teacher"]);
const ALL = parseData(), main = shell("predict");
const id = sess.role === "student" ? sess.id : (urlParams().get("id") || (ALL[0] && ALL[0].id));
const s = ALL.find(x => x.id === id);
const DB = window.PRED_DB || null;      // ฐานข้อมูลผลทำนาย (data/prediction_data.js) แยกจากข้อมูลผลการเรียน

// ===== จุดเสียบโมเดล =====
// ตอนนี้อ่านผลทำนายสำเร็จรูปจาก PRED_DB ถ้าจะต่อโมเดลจริงแบบเรียลไทม์ ให้แก้ฟังก์ชันนี้ที่เดียว
// (เช่น fetch("/api/predict", {body: ฟีเจอร์ ม.3}) แล้วคืนค่าในรูปแบบเดียวกัน)
// คืนค่า: [{plan: "ชื่อแผน", prob: 0-1}, ...] เรียงจากมากไปน้อย 3 อันดับ หรือ null ถ้าไม่มีผล
function getPrediction(studentId) {
  const p = DB && DB.predictions && DB.predictions[studentId];
  return p ? p.slice(0, 3).map(([plan, prob]) => ({ plan, prob: +prob })) : null;
}

if (!s) {
  main.innerHTML = `<div class="card center"><h2>ไม่พบนักเรียน</h2><p><a href="teacher.html">← กลับหน้าครู</a></p></div>`;
} else {
const pred = getPrediction(s.id);
const meta = (DB && DB.meta) || {};
const subs = SUBJ.map(([, name], i) => ({ name, v: s.s3[i].avg }));
const feat = meta.features && meta.features.length
  ? meta.features.join(", ")
  : "GPAX ม.3 และเกรดเฉลี่ยรายวิชา ม.3 ทั้ง 8 กลุ่มสาระ";

// ---------- ส่วนประกอบของหน้า ----------
const backLink = sess.role === "teacher"
  ? `<p><a href="#" onclick="history.length>1?history.back():(location.href='teacher.html');return false">← กลับ</a></p>`
  : "";

const noticeCard = `
  <div class="notice">
    <b>โปรดอ่านก่อน</b> ผลนี้เป็นเพียง<b>การแนะแนวทางสายการเรียน</b>จากข้อมูลผลการเรียน ม.3 เท่านั้น
    ไม่ได้ตัดสินว่านักเรียนควรเลือกแผนการเรียนใด
    การเลือกแผนควรพิจารณาร่วมกับความสนใจ ความถนัด เป้าหมายในอนาคต และปรึกษาครูแนะแนวหรือผู้ปกครอง
  </div>`;

const demoCard = meta.placeholder
  ? `<div class="notice demo">
       <b>ตัวอย่างข้อมูลจำลอง</b> ยังไม่ได้เชื่อมต่อโมเดลจริง ตัวเลขด้านล่างเป็นค่าสาธิตเพื่อแสดงหน้าจอเท่านั้น
     </div>`
  : "";

const predCard = (p, i) => `
  <div class="pred-card r${i + 1}">
    <div class="pred-rank">อันดับ ${i + 1}</div>
    <div class="pred-plan">${p.plan}</div>
    <div class="pred-pct">${(p.prob * 100).toFixed(1)}<small>%</small></div>
    <div class="pred-track"><i style="width:${Math.max(2, p.prob * 100)}%"></i></div>
    <div class="hint" style="margin:6px 0 0">ความน่าจะเป็นจากโมเดล</div>
  </div>`;

const cards = !pred
  ? `<div class="card"><p class="hint">ยังไม่มีผลทำนายสำหรับรหัสนี้ในฐานข้อมูลผลทำนาย</p></div>`
  : `<div class="pred-grid">${pred.map(predCard).join("")}</div>
     <p class="hint">แสดงเฉพาะ 3 อันดับแรก ความน่าจะเป็นรวมจึงอาจไม่ถึง 100%</p>`;

const subjectBar = x => `
  <div class="gbar-row">
    <div class="gbar-label" style="width:96px">${x.name}</div>
    <div class="gbar-track">
      <div class="gbar-fill" style="width:${x.v / 4 * 100}%;background:#E8A612"></div>
    </div>
    <div class="gbar-val">${fmt(x.v)}</div>
  </div>`;

const inputCard = `
  <div class="card">
    <h2>ข้อมูล ม.3 ที่ใช้ในการทำนาย</h2>
    <div class="grid" style="margin-bottom:6px">
      <div class="stat gold"><div class="l">GPAX ม.3</div><div class="v">${fmt(s.g3)}</div></div>
    </div>
    ${subs.map(subjectBar).join("")}
  </div>`;

const modelRow = (label, value) =>
  `<tr><td><b>${label}</b></td><td style="white-space:normal">${value}</td></tr>`;

const modelCard = `
  <div class="card">
    <h2>เกี่ยวกับโมเดล</h2>
    <table><tbody>
      ${modelRow("ชื่อโมเดล", meta.model || "-")}
      ${modelRow("เวอร์ชัน", meta.version || "-")}
      ${modelRow("อัปเดตล่าสุด", meta.updated || "-")}
      ${modelRow("ข้อมูลนำเข้า", feat)}
    </tbody></table>
    ${meta.note ? `<p class="hint" style="margin-top:10px">${meta.note}</p>` : ""}
  </div>`;

// ---------- วาดหน้า ----------
main.innerHTML = `
  ${backLink}
  <h1>ทำนายแนวทางแผนการเรียน</h1>
  ${noticeCard}
  ${demoCard}
  <div class="card">
    <h2>3 แนวทางแผนการเรียนที่ข้อมูลของคุณสอดคล้องมากที่สุด</h2>
    ${cards}
  </div>
  <div class="row2">
    ${inputCard}
    ${modelCard}
  </div>`;
}
