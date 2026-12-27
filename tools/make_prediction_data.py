#!/usr/bin/env python3
"""
สร้าง data/prediction_data.js (ฐานข้อมูลผลทำนาย แยกจาก data.js) จากไฟล์ CSV ผลลัพธ์ของโมเดล

วิธีใช้
  1) รันโมเดลของคุณ แล้วบันทึกผลเป็น data/predictions.csv  (รูปแบบด้านล่าง)
  2) แก้ข้อมูลโมเดลใน data/prediction_meta.json (ชื่อ, เวอร์ชัน, ฟีเจอร์ที่ใช้, placeholder=false)
  3) python3 tools/make_prediction_data.py
  4) รีเฟรชหน้า predict.html

รูปแบบ predictions.csv (ความน่าจะเป็น 0-1, เรียงจากมากไปน้อย, 1 แถวต่อนักเรียน)
  student_id,plan_1,prob_1,plan_2,prob_2,plan_3,prob_3

สร้างข้อมูลจำลองสำหรับเดโม (ไม่ใช่โมเดลจริง):
  python3 tools/make_prediction_data.py --demo
"""
import csv, json, math, sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = lambda *p: os.path.join(ROOT, "data", *p)

def demo():
    rows = list(csv.DictReader(open(D("master_dataset.csv"), encoding="utf-8-sig")))
    import statistics as st
    keys = ["ท.", "ค.", "ว.", "ส.", "พ.", "ศ.", "ง.", "อ."]
    col = {k: [float(r[f"{k} เฉลี่ย_M3"] or 0) for r in rows] for k in keys}
    mu = {k: st.mean(col[k]) for k in keys}; sd = {k: st.pstdev(col[k]) or 1 for k in keys}
    v = lambda r, k: (float(r[f"{k} เฉลี่ย_M3"] or 0) - mu[k]) / sd[k]      # คะแนนมาตรฐาน: จุดแข็งสัมพัทธ์เทียบทั้งโรงเรียน
    mean = lambda *a: sum(a) / len(a)
    plans = {
        "สสวท.":                       lambda r: mean(v(r,"ค."), v(r,"ว."), v(r,"อ.")) + 0.15,
        "วิทยาศาสตร์ คณิตศาสตร์":       lambda r: mean(v(r,"ค."), v(r,"ว.")),
        "อังกฤษ คณิตศาสตร์":            lambda r: mean(v(r,"อ."), v(r,"ค.")),
        "อังกฤษ ภาษาไทย สังคม":         lambda r: mean(v(r,"อ."), v(r,"ท."), v(r,"ส.")),
        "อังกฤษ ญี่ปุ่น":                lambda r: mean(v(r,"อ."), v(r,"ศ."), v(r,"ท.")),
        "อังกฤษ จีน":                    lambda r: mean(v(r,"อ."), v(r,"ท."), v(r,"ส.")) - 0.1,
        "แผนการเรียนการงานอาชีพ":        lambda r: mean(v(r,"ง."), v(r,"พ."), v(r,"ศ.")) - 0.3,
    }
    with open(D("predictions.csv"), "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f); w.writerow(["student_id","plan_1","prob_1","plan_2","prob_2","plan_3","prob_3"])
        for r in rows:
            sc = {p: fn(r) for p, fn in plans.items()}
            z = sum(math.exp(2.2 * s) for s in sc.values())
            top = sorted(((p, math.exp(2.2 * s) / z) for p, s in sc.items()), key=lambda x: -x[1])[:3]
            w.writerow([r["รหัสนักเรียน"]] + [x for p, pr in top for x in (p, round(pr, 4))])
    json.dump({
        "model": "ตัวอย่างข้อมูลจำลอง (ยังไม่ใช่โมเดลจริง)", "version": "demo-0", "updated": "",
        "placeholder": True,
        "features": ["GPAX_M3"] + [f"{k} เฉลี่ย_M3" for k in ["ท.","ค.","ว.","ส.","พ.","ศ.","ง.","อ."]],
        "note": "ค่าในหน้านี้คำนวณด้วยสูตรง่ายๆ จากคะแนน ม.3 เพื่อแสดงตัวอย่างหน้าจอเท่านั้น"
    }, open(D("prediction_meta.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=2)

def build():
    meta = json.load(open(D("prediction_meta.json"), encoding="utf-8"))
    preds = {}
    for r in csv.DictReader(open(D("predictions.csv"), encoding="utf-8-sig")):
        preds[r["student_id"].strip()] = [[r[f"plan_{i}"], float(r[f"prob_{i}"])] for i in (1, 2, 3) if r.get(f"plan_{i}")]
    out = {"meta": meta, "predictions": preds}
    open(D("prediction_data.js"), "w", encoding="utf-8").write(
        "// สร้างโดย tools/make_prediction_data.py จาก data/predictions.csv  (ฐานข้อมูลผลทำนาย แยกจาก data.js)\n"
        "window.PRED_DB = " + json.dumps(out, ensure_ascii=False) + ";\n")
    print(f"สร้าง data/prediction_data.js แล้ว: {len(preds)} นักเรียน")

if __name__ == "__main__":
    if "--demo" in sys.argv: demo()
    build()
