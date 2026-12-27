const sess = requireRole(["student", "teacher"]);
const ALL = parseData(), main = shell("student");
const id = sess.role === "student" ? sess.id : urlParams().get("id");
const s = ALL.find(x => x.id === id);
const noPeer = `<p class="hint">กลุ่มเปรียบเทียบมีจำนวนน้อยเกินไป ไม่พอสำหรับแสดงผลอย่างมีความหมาย</p>`;

if (!s) {
  main.innerHTML = `<div class="card center"><h2>ไม่พบนักเรียน</h2><p><a href="teacher.html">← กลับหน้าครู</a></p></div>`;
} else {
  const m = buildModel(ALL, s); let view = getView();

  // ---------- ส่วนประกอบ ----------
  const swItem = (x, c) => `<div class="sw-item ${c}"><span>${x.name}</span><span>${fmt(x.v)}</span></div>`;
  const swCols = M => `<div class="sw-cols"><div><div class="sw-title">จุดแข็ง</div><div class="sw-list">${M.strengths.map(x => swItem(x, "good")).join("")}</div></div>
    <div><div class="sw-title">จุดที่ควรพัฒนา</div><div class="sw-list">${M.weak.map(x => swItem(x, "bad")).join("")}</div></div></div>`;
  const rangeCard = M => `<div class="card"><h2>เทียบเพื่อนร่วมห้อง ม.${M.lv} — คุณสูงกว่าค่าเฉลี่ยห้อง ${M.above} / 8 วิชา</h2>
    ${M.enough ? `<p class="hint">ตำแหน่งรายวิชา (ห้อง ${M.L.r} รุ่น ${M.L.y}) — ● คุณ | เส้นทอง = เฉลี่ยห้อง ${M.below.length ? "· ต่ำกว่าเฉลี่ย: " + M.below.join(", ") : ""}</p>
    ${M.sub.map(x => `<div class="rb-row"><div class="rb-top"><span class="rb-name">${x.name}</span><span class="rb-nums">${fmt(x.min)}–${fmt(x.mean)}–${fmt(x.max)} · คุณ <b>${fmt(x.v)}</b></span></div>
      <div class="rb-track"><div class="rb-avg" style="left:${pct(x.mean, x.min, x.max)}%"></div><div class="rb-dot" style="left:${pct(x.v, x.min, x.max)}%"></div></div></div>`).join("")}
    <div class="rb-legend">ตัวเลข = ต่ำสุด–เฉลี่ย–สูงสุดของห้อง (เต็ม 4.00)</div>` : noPeer}</div>`;

  function radarSVG(series) {             // series = [{vals:[8], lv}]
    const poly = v => v.map((x, i) => radarPt(x, i).map(a => a.toFixed(1)).join(",")).join(" ");
    const grid = [1, 2, 3, 4].map(k => `<polygon points="${poly(SUBJ.map(() => k))}" fill="none" stroke="#1B4332" stroke-opacity=".10"/>`).join("");
    const spokes = SUBJ.map((_, i) => { const p = radarPt(4, i); return `<line x1="${RAD.cx}" y1="${RAD.cy}" x2="${p[0].toFixed(1)}" y2="${p[1].toFixed(1)}" stroke="#1B4332" stroke-opacity=".12"/>`; }).join("");
    const polys = series.map(se => `<polygon points="${poly(se.vals)}" fill="${SER[se.lv].stroke}" fill-opacity=".3" stroke="${SER[se.lv].stroke}" stroke-width="2"/>`).join("");
    const names = SUBJ.map((x, i) => { const p = radarPt(4, i, 22); return `<text x="${p[0].toFixed(1)}" y="${(p[1] + 4).toFixed(1)}" text-anchor="${radarAnchor(i)}" font-size="11" font-weight="600" fill="#1B4332">${x[2]}</text>`; }).join("");
    const vals = series.map((se, si) => se.vals.map((v, i) => { const p = radarPt(v, i, radarValEx(series, si, i)); return `<text x="${p[0].toFixed(1)}" y="${p[1].toFixed(1)}" text-anchor="middle" font-size="7.5" font-weight="700" fill="${SER[se.lv].txt}">${fmt(v)}</text>`; }).join("")).join("");
    return `<svg viewBox="0 0 320 312" class="svgc">${grid}${spokes}${polys}${names}${vals}</svg>`;
  }
  function barSVG(series) {
    const n = series.length, g = [150, 112.5, 75, 37.5].map((y, k) => `<line x1="0" y1="${y}" x2="300" y2="${y}" stroke="#1B4332" stroke-opacity="${k ? .08 : .14}"/>`).join("");
    const bars = SUBJ.map((x, gi) => series.map((se, si) => { const b = barRect(n, si, gi, se.vals[gi]);
      return `<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="3" fill="${SER[se.lv].bar}"/><text x="${b.x + b.w / 2}" y="${barLabelY(series, si, gi, b)}" text-anchor="middle" font-size="6.5" font-weight="700" fill="${SER[se.lv].txt}">${fmt(se.vals[gi])}</text>`; }).join("")
      + `<text x="${BAR.start + gi * BAR.groupW + 13}" y="166" text-anchor="middle" font-size="9" fill="#1B4332" opacity=".7">${x[2]}</text>`).join("");
    const lx = n === 2 ? 70 : 110, leg = series.map((se, k) => `<rect x="${lx + k * 45}" y="181" width="9" height="9" rx="2" fill="${SER[se.lv].bar}"/><text x="${lx + 12 + k * 45}" y="189" font-size="9" fill="#1B4332">${SER[se.lv].name}</text>`).join("");
    return `<svg viewBox="0 0 300 195" class="svgc">${g}${bars}${leg}</svg>`;
  }
  const qRow = (title, Q, v) => { const a = pct(Q.q1, Q.min, Q.max), b = pct(Q.med, Q.min, Q.max), c = pct(Q.q3, Q.min, Q.max), mk = pct(v, Q.min, Q.max);
    return `<div class="qov-row"><div class="qov-title">${title} <span class="qov-n">(n=${Q.n} คน)</span></div>
    <div class="qov-track"><div class="qov-zone" style="width:${a}%;background:#FFF6DA"></div><div class="qov-zone" style="width:${b - a}%;background:#FFEFC2"></div><div class="qov-zone" style="width:${c - b}%;background:#DDEFE1"></div><div class="qov-zone" style="width:${100 - c}%;background:#E7F5EA"></div>
      <div class="qov-tick" style="left:${a}%"><span>Q1: ${fmt(Q.q1)}</span></div><div class="qov-tick" style="left:${b}%"><span>กลาง: ${fmt(Q.med)}</span></div><div class="qov-tick" style="left:${c}%"><span>Q3: ${fmt(Q.q3)}</span></div>
      <div class="qov-marker" style="left:${mk}%"><div class="qov-markerlabel">คุณ ${fmt(v)} · ${Q.label}</div></div></div>
    <div class="qov-spacer"></div><div class="qov-end"><span>ต่ำสุด ${fmt(Q.min)}</span><span>สูงสุด ${fmt(Q.max)}</span></div></div>`; };

  // ---------- มุมมอง: ทั้งหมด ----------
  function allView() {
    const gMax = Math.max(...m.topGrowth.map(x => Math.abs(x.d))) || 1, GC = ["#E8A612", "#2D6A4F", "#88B04B", "#CBB35A"], pi = pathInfo(m), q3 = m.m3, q6 = m.m6, both = q3.enough && q6.enough;
    return `
    <div class="card"><h2>ภาพรวม · Overview</h2>
      <div class="grid" style="margin-bottom:8px">
        <div class="stat gold"><div class="l">GPAX ม.3</div><div class="v">${fmt(s.g3)}</div></div>
        <div class="stat"><div class="l">GPAX ปัจจุบัน</div><div class="v">${fmt(s.g6)}</div><div class="up" style="font-size:12px">${m.gd >= 0 ? "▲ +" : "▼ "}${fmt(Math.abs(m.gd))}</div></div>
        <div class="stat"><div class="l">อันดับในห้อง ม.6</div><div class="v">${q6.rank}<small style="font-size:13px"> / ${q6.peers.length}</small></div></div></div>
      <div class="chips" style="margin-bottom:12px"><span class="chip gold">${s.p3}</span><span>→</span><span class="chip green">${s.p6}</span></div>
      ${swCols(q6)}<p class="hint" style="margin-top:10px">จุดแข็ง/จุดที่ควรพัฒนา คิดจากคะแนน ม.6 · เปรียบเทียบเฉพาะเพื่อนห้อง ${s.r6} รุ่น ${s.c6}</p></div>
    <div class="card"><h2>ประวัติการเรียน</h2><div class="tablewrap"><table><thead><tr><th>ระดับ</th><th>ห้อง</th><th>รุ่น</th><th>แผนการเรียน</th><th>GPAX</th></tr></thead><tbody>
      <tr><td><b>ม.3</b></td><td>${s.r3}</td><td>${s.c3}</td><td>${s.p3}</td><td>${fmt(s.g3)}</td></tr><tr><td><b>ม.6</b></td><td>${s.r6}</td><td>${s.c6}</td><td>${s.p6}</td><td>${fmt(s.g6)}</td></tr></tbody></table></div></div>
    <div class="card"><h2>ผลการเรียนแต่ละวิชา</h2><div class="tablewrap"><table><thead><tr><th>วิชา</th><th>ม.3</th><th>ม.6</th><th>เปลี่ยนแปลง</th><th>เฉลี่ยห้อง ม.6</th></tr></thead><tbody>
      ${m.growth.map((x, i) => `<tr><td><b>${x.name}</b></td><td>${fmt(x.m3)}</td><td><b>${fmt(x.m6)}</b></td><td>${delta(x.d)}</td><td>${fmt(q6.sub[i].mean)}</td></tr>`).join("")}</tbody></table></div></div>
    ${rangeCard(q6)}
    <div class="row2"><div class="card"><h2>Radar 8 วิชา · ม.3 (ทอง) vs ม.6 (เขียว)</h2><p class="hint">คะแนนเพิ่มขึ้น ${m.improved} / 8 วิชา</p>${radarSVG([{ lv: 3, vals: q3.sub.map(x => x.v) }, { lv: 6, vals: q6.sub.map(x => x.v) }])}</div>
      <div class="card"><h2>กราฟแท่ง ม.3 vs ม.6</h2><p class="hint">เปลี่ยนแปลงเฉลี่ยต่อวิชา ${m.avgD >= 0 ? "+" : ""}${fmt(m.avgD)} · เต็ม 4.00</p>${barSVG([{ lv: 3, vals: q3.sub.map(x => x.v) }, { lv: 6, vals: q6.sub.map(x => x.v) }])}</div></div>
    <div class="row2"><div class="card"><h2>วิชาที่เปลี่ยนแปลงมากสุด (ม.6 − ม.3)</h2>${m.topGrowth.map((x, k) => `<div class="gbar-row"><div class="gbar-label">${x.short}</div><div class="gbar-track"><div class="gbar-fill" style="width:${Math.max(8, Math.abs(x.d) / gMax * 100)}%;background:${GC[k]}"></div></div><div class="gbar-val">${x.d >= 0 ? "+" : ""}${fmt(x.d)}</div></div>`).join("")}</div>
      <div class="card"><h2>เส้นทางการเรียน</h2><div class="chips" style="margin-bottom:8px"><span class="chip ${pi.label === "ย้ายแผน" ? "gold" : "green"}">${pi.label}</span></div><p class="back-text">${pi.note}</p></div></div>
    <div class="card"><h2>ตำแหน่ง Quartile ม.3 vs ม.6 ${both ? `<span class="chip gold">${q3.q.label}</span> → <span class="chip green">${q6.q.label}</span>` : ""}</h2>
      ${both ? `<p class="hint">เทียบกับเพื่อนห้องเดียวกัน รุ่นเดียวกันเท่านั้น</p>${qRow(`ม.3 · ห้อง ${s.r3} รุ่น ${s.c3}`, q3.q, s.g3)}${qRow(`ม.6 · ห้อง ${s.r6} รุ่น ${s.c6}`, q6.q, s.g6)}` : noPeer}</div>
    <div class="card"><h2>Insight ของคุณ</h2><p class="back-text">GPAX เปลี่ยนจาก <b>${fmt(s.g3)} → ${fmt(s.g6)}</b>${both ? ` เทียบเพื่อนร่วมห้อง ขยับจาก ${q3.q.label} สู่ ${q6.q.label}` : ""} ${m.gd >= 0 ? "🎉" : ""}<br>จุดแข็งคือ <b>${q6.strengths[0].name}</b> · วิชาที่เปลี่ยนแปลงเร็วสุดคือ <b>${m.topGrowth[0].name} (${m.topGrowth[0].d >= 0 ? "+" : ""}${fmt(m.topGrowth[0].d)})</b></p></div>`;
  }

  // ---------- มุมมอง: เฉพาะ ม.3 หรือ ม.6 ----------
  function levelView(lv) {
    const M = lv === 3 ? m.m3 : m.m6, L = M.L, vals = M.sub.map(x => x.v);
    return `
    <div class="card"><h2>ภาพรวม ม.${lv}</h2>
      <div class="grid" style="margin-bottom:8px">
        <div class="stat ${lv === 3 ? "gold" : ""}"><div class="l">GPAX ม.${lv}</div><div class="v">${fmt(L.g)}</div></div>
        <div class="stat"><div class="l">อันดับในห้อง</div><div class="v">${M.rank}<small style="font-size:13px"> / ${M.peers.length}</small></div></div>
        <div class="stat"><div class="l">ตำแหน่ง Quartile</div><div class="v">${M.enough ? M.q.label : "-"}</div></div>
        <div class="stat"><div class="l">ห้อง / รุ่น</div><div class="v" style="font-size:20px">${L.r} / ${L.y}</div></div></div>
      <div class="chips" style="margin-bottom:12px"><span class="chip ${lv === 3 ? "gold" : "green"}">${L.p}</span></div>${swCols(M)}</div>
    <div class="card"><h2>ผลการเรียนแต่ละวิชา ม.${lv}</h2><div class="tablewrap"><table><thead><tr><th>วิชา</th><th>หน่วยที่เรียน</th><th>ม.${lv}</th><th>เฉลี่ยห้อง</th><th>เทียบห้อง</th></tr></thead><tbody>
      ${M.sub.map(x => `<tr><td><b>${x.name}</b></td><td>${x.cr || "-"}</td><td><b>${fmt(x.v)}</b></td><td>${fmt(x.mean)}</td><td>${x.v < x.mean ? '<span class="badge watch">ต่ำกว่าห้อง</span>' : '<span class="badge ok">ไม่ต่ำกว่าห้อง</span>'}</td></tr>`).join("")}</tbody></table></div></div>
    ${rangeCard(M)}
    <div class="row2"><div class="card"><h2>Radar 8 วิชา · ม.${lv}</h2><p class="hint">ตัวเลข = เกรดเฉลี่ยรายวิชา (เต็ม 4.00)</p>${radarSVG([{ lv, vals }])}</div>
      <div class="card"><h2>กราฟแท่ง ม.${lv}</h2><p class="hint">เปรียบเทียบทุกวิชา · เต็ม 4.00</p>${barSVG([{ lv, vals }])}</div></div>
    <div class="card"><h2>ตำแหน่ง Quartile ม.${lv} ${M.enough ? `<span class="chip ${lv === 3 ? "gold" : "green"}">${M.q.label}</span>` : ""}</h2>${M.enough ? `<p class="hint">เทียบกับเพื่อนห้องเดียวกัน รุ่นเดียวกันเท่านั้น</p>${qRow(`ม.${lv} · ห้อง ${L.r} รุ่น ${L.y}`, M.q, L.g)}` : noPeer}</div>
    <div class="card"><h2>Insight ของคุณ</h2><p class="back-text">GPAX ม.${lv} คือ <b>${fmt(L.g)}</b> อันดับที่ <b>${M.rank}</b> จาก ${M.peers.length} คนในห้อง${M.enough ? ` (${M.q.label})` : ""}<br>จุดแข็งคือ <b>${M.strengths[0].name}</b> · วิชาที่ควรพัฒนาก่อนคือ <b>${M.weak[0].name}</b> (${fmt(M.weak[0].v)})</p></div>`;
  }

  // ---------- หน้าหลัก ----------
  main.innerHTML = `${sess.role === "teacher" ? `<p><a href="#" onclick="history.length>1?history.back():(location.href='teacher.html');return false">← กลับ</a></p>` : ""}
    <h1>นักเรียนรหัส ${s.id} ${badge(s)}</h1>
    <div class="card toolbar"><label for="view">เลือกดูผลการเรียน</label><select id="view">${VIEWS.map(v => `<option value="${v[0]}">${v[1]}</option>`).join("")}</select>
      <a href="grade-predict.html${sess.role === "teacher" ? "?id=" + s.id : ""}" style="margin-left:6px"><button class="btn" style="background:var(--forest-mid)">ทำนายเกรด ม.6</button></a>
      <a href="save-image.html${sess.role === "teacher" ? "?id=" + s.id : ""}" id="savelink"><button class="btn">บันทึกภาพ</button></a></div>
    <div id="dash"></div>`;
  const sel = document.getElementById("view"); sel.value = view;
  const draw = () => { document.getElementById("dash").innerHTML = view === "all" ? allView() : levelView(+view); };
  sel.onchange = e => { view = e.target.value; setView(view); draw(); };
  draw();
}
