// ===== grade-predict.js =====
// หน้าทำนายเกรด ม.6 ด้วย Pearson Mean-Adjusted Collaborative Filtering
// รองรับทั้ง student (ดูของตนเอง) และ teacher (เลือกดูนักเรียนได้ทันที พร้อมตารางสรุปทั้งห้อง)

const sess = requireRole(["student", "teacher"]);
const ALL  = parseData();
const main = shell("grade-predict");
const GDB  = window.GRADE_PRED_DB || null;
const isTeacher = sess.role === "teacher";

const P = urlParams();
const years = [...new Set(ALL.map(s => s.c3))].filter(Boolean).sort((a, b) => b - a);

let curYear = years.includes(+P.get("year")) ? +P.get("year") : years[0];
const roomsOfYear = y => [...new Set(ALL.filter(s => s.c3 === y).map(s => s.r3))].filter(Boolean).sort((a, b) => a - b);

let curRoom = P.get("room") || "all";
if (curRoom !== "all" && !roomsOfYear(curYear).includes(+curRoom)) {
  curRoom = "all";
}

let activeId = isTeacher ? (P.get("id") || "") : sess.id;
let searchQ = "";

// Helper: ดึงข้อมูลทำนายของนักเรียน
function getPredData(studentId) {
  if (!GDB || !GDB.predictions) return null;
  return GDB.predictions[studentId] || null;
}

// Helper: เกณฑ์ประเมิน GPAX
function gpaxGrade(g) {
  if (g >= 3.5) return { txt: "ดีเยี่ยม", cls: "ok" };
  if (g >= 3.0) return { txt: "ดี", cls: "ok" };
  if (g >= 2.5) return { txt: "ปานกลาง", cls: "watch" };
  if (g >= 2.0) return { txt: "ผ่านเกณฑ์", cls: "watch" };
  return { txt: "ต้องพัฒนา", cls: "high" };
}

// คัดกรองรายชื่อนักเรียนตามปีและห้องที่เลือก
function getScopedStudents() {
  return ALL.filter(s => s.c3 === curYear && (curRoom === "all" || s.r3 === +curRoom));
}

// ค้นหานักเรียนที่กำลังเลือก หรือหาตัวแทนอัตโนมัติหากยังไม่ได้เลือก
function resolveActiveStudent() {
  if (!isTeacher) {
    return ALL.find(x => x.id === sess.id) || null;
  }
  if (activeId) {
    const found = ALL.find(x => x.id === activeId);
    if (found) return found;
  }
  const scope = getScopedStudents();
  if (scope.length > 0) {
    activeId = scope[0].id;
    return scope[0];
  }
  return ALL[0] || null;
}

// วาดเนื้อหาทั้งหมด
function render() {
  const s = resolveActiveStudent();
  if (!s) {
    main.innerHTML = `<div class="card center"><h2>ไม่พบข้อมูลนักเรียน</h2><p><a href="teacher.html">← กลับหน้าครู</a></p></div>`;
    return;
  }

  const pd   = getPredData(s.id);
  const meta = (GDB && GDB.meta) || {};
  const predGpax = pd ? pd.pred_gpax : null;
  const gradeEval = predGpax !== null ? gpaxGrade(predGpax) : null;
  const actualGpax = s.g6 || null;

  // ---------- แถบควบคุมสำหรับครู ----------
  let teacherToolbar = "";
  if (isTeacher) {
    const scope = getScopedStudents();
    const studentOpts = scope.map(st => {
      const p = getPredData(st.id);
      const pg = p ? `ทำนาย ${fmt(p.pred_gpax)}` : "-";
      return `<option value="${st.id}" ${st.id === s.id ? "selected" : ""}>${st.id} · ห้อง ${st.r3} · GPAX ${fmt(st.g3)} (${pg})</option>`;
    }).join("");

    teacherToolbar = `
    <div class="card toolbar" style="margin-bottom:14px">
      <label for="f-yr">ปีการศึกษา</label>
      <select id="f-yr">
        ${years.map(y => `<option value="${y}" ${y === curYear ? "selected" : ""}>${yearBE(y)}</option>`).join("")}
      </select>
      <label for="f-room">ห้อง ม.3</label>
      <select id="f-room">
        <option value="all" ${curRoom === "all" ? "selected" : ""}>ทุกห้อง</option>
        ${roomsOfYear(curYear).map(r => `<option value="${r}" ${+curRoom === r ? "selected" : ""}>ห้อง ${r}</option>`).join("")}
      </select>
      <label for="f-stu">เลือกนักเรียน</label>
      <select id="f-stu" style="min-width:240px">
        ${studentOpts.length ? studentOpts : `<option value="">ไม่มีนักเรียนในกลุ่มนี้</option>`}
      </select>
      <input id="f-search" placeholder="ค้นหารหัสนักเรียน..." value="${searchQ}" style="min-width:150px">
    </div>`;
  }

  // ---------- Notice Banner ----------
  const noticeCard = `
  <div class="notice">
    <b>ข้อแนะนำในการใช้งาน:</b> ผลการพยากรณ์นี้ประมวลผลด้วยโมเดล Pearson Collaborative Filtering
    โดยวิเคราะห์เปรียบเทียบจากแบบจำลองผลการเรียน ม.3 ของรุ่นพี่ที่มีคุณลักษณะใกล้เคียงกันที่สุด (k=${meta.best_k || 15})
    เพื่อใช้ประกอบการวางแผนการศึกษาต่อและการแนะแนวทางสายการเรียน
  </div>`;

  // ---------- สถิติสรุปด้านบน ----------
  const statsOverview = `
  <div class="grid" style="margin-bottom:14px">
    <div class="stat gold">
      <div class="l">GPAX ม.3</div>
      <div class="v">${fmt(s.g3)}</div>
    </div>
    <div class="stat">
      <div class="l">ทำนาย GPAX ม.6</div>
      <div class="v" style="color:var(--forest-mid)">${predGpax !== null ? fmt(predGpax) : "-"}</div>
      ${gradeEval ? `<div style="margin-top:2px"><span class="badge ${gradeEval.cls}">${gradeEval.txt}</span></div>` : ""}
    </div>
    <div class="stat">
      <div class="l">แผนการเรียน ม.3</div>
      <div class="v" style="font-size:18px">${s.p3 || "-"}</div>
      <div class="hint" style="margin:2px 0 0">ห้อง ${s.r3} / รุ่น ${s.c3}</div>
    </div>
    <div class="stat">
      <div class="l">แผนแนะนำอันดับ 1</div>
      <div class="v" style="font-size:16px;color:var(--forest)">${pd && pd.plans[0] ? pd.plans[0][0] : "-"}</div>
      <div class="hint" style="margin:2px 0 0">${pd && pd.plans[0] ? (pd.plans[0][1] * 100).toFixed(1) + "%" : ""}</div>
    </div>
    ${actualGpax ? `
    <div class="stat">
      <div class="l">GPAX ม.6 จริง</div>
      <div class="v">${fmt(actualGpax)}</div>
      <div class="hint" style="margin:2px 0 0;font-weight:700;color:${Math.abs(predGpax - actualGpax) <= 0.3 ? "var(--forest)" : "var(--gold)"}">
        คลาดเคลื่อน ${fmt(Math.abs(predGpax - actualGpax))}
      </div>
    </div>` : ""}
  </div>`;

  // ---------- การ์ด 3 แผนการเรียนแนะนำ ----------
  const planCards = pd && pd.plans && pd.plans.length ? pd.plans.map((p, i) => {
    const pct = (p[1] * 100).toFixed(1);
    const isChosen = actualGpax && p[0] === s.p6;
    return `
    <div class="pred-card r${i + 1}">
      <div class="pred-rank">อันดับ ${i + 1} ${isChosen ? '<span class="badge ok" style="margin-left:4px">เลือกจริง</span>' : ""}</div>
      <div class="pred-plan">${p[0]}</div>
      <div class="pred-pct">${pct}<small>%</small></div>
      <div class="pred-track"><i style="width:${Math.max(3, +pct)}%"></i></div>
      <div class="hint" style="margin-top:6px">ความน่าจะเป็นจาก Pearson Weight</div>
    </div>`;
  }).join("") : `<p class="hint">ไม่มีข้อมูลแผนการเรียนแนะนำ</p>`;

  // ---------- แถบคะแนน 8 กลุ่มสาระ ม.3 ----------
  const subjectBars = SUBJ.map(([k, name], i) => {
    const val = (s.s3[i] && s.s3[i].avg) || 0;
    const bgCol = val >= 3.0 ? "var(--forest-mid)" : val >= 2.0 ? "var(--gold-strong)" : "var(--red)";
    return `
    <div class="gbar-row">
      <div class="gbar-label" style="width:105px">${name}</div>
      <div class="gbar-track"><div class="gbar-fill" style="width:${val / 4 * 100}%;background:${bgCol}"></div></div>
      <div class="gbar-val">${fmt(val)}</div>
    </div>`;
  }).join("");

  const inputDetailCard = `
  <div class="card">
    <h2>เกรดเฉลี่ยรายกลุ่มสาระ ม.3</h2>
    <div class="hint" style="margin-bottom:10px">ใช้เป็นตัวแปรนำเข้าคำนวณ Pearson Correlation เพื่อค้นหาเพื่อนร่วมชั้นที่ใกล้เคียงที่สุด</div>
    ${subjectBars}
  </div>`;

  // ---------- ข้อมูลโมเดล ----------
  const modelInfoCard = `
  <div class="card">
    <h2>รายละเอียดโมเดลพยากรณ์</h2>
    <table><tbody>
      <tr><td><b>อัลกอริทึม</b></td><td style="white-space:normal">${meta.model || "Pearson Mean-Adjusted CF"}</td></tr>
      <tr><td><b>จำนวนเพื่อนบ้าน (k)</b></td><td>k = ${meta.best_k || 15} คนที่คล้ายกันที่สุด</td></tr>
      <tr><td><b>สูตรปรับค่าเฉลี่ย</b></td><td style="white-space:normal">Resnick Formula (ขจัดความลำเอียงส่วนบุคคล)</td></tr>
      <tr><td><b>ข้อมูลนำเข้า</b></td><td style="white-space:normal">GPAX ม.3 และเกรดเฉลี่ย 8 กลุ่มสาระ</td></tr>
      <tr><td><b>ผลประเมินโมเดล</b></td><td style="white-space:normal">${meta.note || "MAE เฉลี่ย ≈ 0.334 จาก 5-Fold Cross Validation"}</td></tr>
    </tbody></table>
  </div>`;

  // ---------- ตารางสรุปนักเรียนทั้งห้อง (สำหรับครู) ----------
  let teacherClassTable = "";
  if (isTeacher) {
    const allInScope = getScopedStudents();
    const filteredList = searchQ
      ? allInScope.filter(x => x.id.includes(searchQ))
      : allInScope;

    const rows = filteredList.map((st, idx) => {
      const p = getPredData(st.id);
      const pg = p ? p.pred_gpax : null;
      const gEval = pg !== null ? gpaxGrade(pg) : null;
      const topPlan = p && p.plans[0] ? `${p.plans[0][0]} (${(p.plans[0][1] * 100).toFixed(0)}%)` : "-";
      const plan2 = p && p.plans[1] ? p.plans[1][0] : "-";
      const isCurrent = st.id === s.id;

      return `
      <tr class="click ${isCurrent ? "selected-row" : ""}" data-sid="${st.id}">
        <td>${idx + 1}</td>
        <td>
          <b>${st.id}</b>
          ${isCurrent ? '<span class="badge ok" style="margin-left:4px">กำลังดู</span>' : ""}
        </td>
        <td>ห้อง ${st.r3}</td>
        <td>${fmt(st.g3)}</td>
        <td>
          ${pg !== null ? `<b>${fmt(pg)}</b> <span class="badge ${gEval.cls}">${gEval.txt}</span>` : "-"}
        </td>
        <td style="white-space:normal;min-width:130px;font-size:12px">${topPlan}</td>
        <td style="white-space:normal;min-width:110px;font-size:12px;color:rgba(32,52,43,.7)">${plan2}</td>
        <td>${st.g6 ? fmt(st.g6) : "-"}</td>
        <td><button class="btn-sm" data-action="view" data-sid="${st.id}">ดูผล</button></td>
      </tr>`;
    }).join("");

    teacherClassTable = `
    <div class="card" id="class-table-section">
      <h2>ตารางสรุปผลทำนายเกรด ม.6 ของนักเรียน (${filteredList.length} คน)</h2>
      <p class="hint">คลิกที่แถวหรือกดปุ่มเพื่อสลับดูผลวิเคราะห์ของนักเรียนคนนั้นได้ทันที</p>
      <div class="tablewrap tall">
        <table>
          <thead>
            <tr>
              <th>ลำดับ</th>
              <th>รหัสนักเรียน</th>
              <th>ห้อง ม.3</th>
              <th>GPAX ม.3</th>
              <th>ทำนาย GPAX ม.6</th>
              <th>แผนแนะนำอันดับ 1</th>
              <th>แผนแนะนำอันดับ 2</th>
              <th>GPAX จริง</th>
              <th>การดำเนินการ</th>
            </tr>
          </thead>
          <tbody>
            ${rows.length ? rows : `<tr><td colspan="9" style="text-align:center;padding:20px;color:rgba(32,52,43,.5)">ไม่พบนักเรียนตามเงื่อนไขที่ค้นหา</td></tr>`}
          </tbody>
        </table>
      </div>
    </div>`;
  }

  // ---------- Render สู่หน้าจอ ----------
  const backBtn = isTeacher
    ? `<p><a href="teacher.html">← กลับหน้าภาพรวมครู</a></p>`
    : "";

  main.innerHTML = `
    ${backBtn}
    <h1>ทำนายเกรด ม.6 ${badge(s)}</h1>
    <p class="hint">รหัสนักเรียน: <b>${s.id}</b> · แผนการเรียน ม.3: <b>${s.p3 || "-"}</b> · ห้อง ${s.r3} (รุ่น ${s.c3})</p>
    ${teacherToolbar}
    ${statsOverview}
    ${noticeCard}
    <div class="card">
      <h2>3 แผนการเรียนที่โมเดลแนะนำสำหรับนักเรียน</h2>
      <div class="pred-grid">${planCards}</div>
      <p class="hint" style="margin-top:6px">คำนวณจากค่าน้ำหนักความคล้ายคลึงของผลการเรียน ม.3 กับผู้เรียนในอดีต</p>
    </div>
    <div class="row2">
      ${inputDetailCard}
      ${modelInfoCard}
    </div>
    ${teacherClassTable}
  `;

  // ผูก Event Listeners สำหรับครู
  if (isTeacher) {
    saveParams({ id: s.id, year: curYear, room: curRoom });

    const elYr = document.getElementById("f-yr");
    const elRoom = document.getElementById("f-room");
    const elStu = document.getElementById("f-stu");
    const elSearch = document.getElementById("f-search");

    if (elYr) {
      elYr.onchange = e => {
        curYear = +e.target.value;
        curRoom = "all";
        activeId = "";
        searchQ = "";
        render();
      };
    }

    if (elRoom) {
      elRoom.onchange = e => {
        curRoom = e.target.value;
        activeId = "";
        searchQ = "";
        render();
      };
    }

    if (elStu) {
      elStu.onchange = e => {
        if (e.target.value) {
          activeId = e.target.value;
          render();
        }
      };
    }

    if (elSearch) {
      elSearch.oninput = e => {
        searchQ = e.target.value.trim();
        // ถ้าค้นหาแล้วตรงกับ id เต็ม ให้เลือกคนนั้นทันที
        const exactMatch = ALL.find(x => x.id === searchQ);
        if (exactMatch) {
          activeId = exactMatch.id;
          curYear = exactMatch.c3;
          curRoom = "" + exactMatch.r3;
          render();
          return;
        }
        // อัปเดตเฉพาะตารางรายชื่อ
        const tableSec = document.getElementById("class-table-section");
        if (tableSec) {
          const scope = getScopedStudents();
          const filtered = searchQ ? scope.filter(x => x.id.includes(searchQ)) : scope;
          const tbody = tableSec.querySelector("tbody");
          if (tbody) {
            tbody.innerHTML = filtered.map((st, idx) => {
              const p = getPredData(st.id);
              const pg = p ? p.pred_gpax : null;
              const gEval = pg !== null ? gpaxGrade(pg) : null;
              const topPlan = p && p.plans[0] ? `${p.plans[0][0]} (${(p.plans[0][1] * 100).toFixed(0)}%)` : "-";
              const plan2 = p && p.plans[1] ? p.plans[1][0] : "-";
              const isCurrent = st.id === s.id;
              return `
              <tr class="click ${isCurrent ? "selected-row" : ""}" data-sid="${st.id}">
                <td>${idx + 1}</td>
                <td><b>${st.id}</b> ${isCurrent ? '<span class="badge ok" style="margin-left:4px">กำลังดู</span>' : ""}</td>
                <td>ห้อง ${st.r3}</td>
                <td>${fmt(st.g3)}</td>
                <td>${pg !== null ? `<b>${fmt(pg)}</b> <span class="badge ${gEval.cls}">${gEval.txt}</span>` : "-"}</td>
                <td style="white-space:normal;min-width:130px;font-size:12px">${topPlan}</td>
                <td style="white-space:normal;min-width:110px;font-size:12px;color:rgba(32,52,43,.7)">${plan2}</td>
                <td>${st.g6 ? fmt(st.g6) : "-"}</td>
                <td><button class="btn-sm" data-action="view" data-sid="${st.id}">ดูผล</button></td>
              </tr>`;
            }).join("") || `<tr><td colspan="9" style="text-align:center;padding:20px;color:rgba(32,52,43,.5)">ไม่พบนักเรียนตามเงื่อนไขที่ค้นหา</td></tr>`;
          }
        }
      };
    }

    // คลิกแถวในตารางเพื่อเลือกดูนักเรียนคนนั้น
    const tableWrap = document.getElementById("class-table-section");
    if (tableWrap) {
      tableWrap.onclick = e => {
        const row = e.target.closest("[data-sid]");
        if (row && row.dataset.sid) {
          activeId = row.dataset.sid;
          render();
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      };
    }
  }
}

// เริ่มต้นวาดหน้าจอ
render();
