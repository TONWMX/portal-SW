#!/usr/bin/env python3
"""
สร้าง data/grade_prediction_data.js โดยใช้ Pearson Mean-Adjusted CF
เพื่อทำนาย:
  1. GPAX ม.6 (จาก GPAX + เกรดรายวิชา ม.3)
  2. แผนการเรียนที่เหมาะสม 3 อันดับ (พร้อม predicted GPAX ในแต่ละแผน)

วิธีใช้:
  cd d:/final_project_4-1/Semi_Final_Web-1
  python tools/make_grade_prediction_data.py

Output: data/grade_prediction_data.js
"""
import csv, json, os, sys, math, warnings
import numpy as np
import pandas as pd
warnings.filterwarnings('ignore')

ROOT   = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA   = os.path.join(ROOT, 'data', 'master_dataset.csv')
OUT_JS = os.path.join(ROOT, 'data', 'grade_prediction_data.js')

# ───────────────────────────────────────────────
# 1.  โหลดข้อมูลดิบจาก master_dataset.csv
# ───────────────────────────────────────────────
print(f"[1/5] โหลดข้อมูลจาก {DATA}")
df = pd.read_csv(DATA, encoding='utf-8-sig')
print(f"      พบ {len(df)} แถว, {df.shape[1]} คอลัมน์")

SUBJ_KEYS = ['ท.', 'ค.', 'ว.', 'ส.', 'พ.', 'ศ.', 'ง.', 'อ.']
SUBJ_NAMES = {
    'ท.': 'ภาษาไทย', 'ค.': 'คณิตศาสตร์', 'ว.': 'วิทยาศาสตร์', 'ส.': 'สังคมศึกษา',
    'พ.': 'สุขศึกษาฯ', 'ศ.': 'ศิลปะ', 'ง.': 'การงานอาชีพ', 'อ.': 'ภาษาอังกฤษ'
}

# feature ม.3 ที่จะใช้
M3_FEAT_COLS = ['GPAX_M3'] + [f'{k} เฉลี่ย_M3' for k in SUBJ_KEYS]
M6_GPAX_COL  = 'GPAX_M6'
M6_PLAN_COL  = 'แผนการเรียน_M6'

# กรองแถวที่ไม่มีข้อมูล
df = df.dropna(subset=M3_FEAT_COLS + [M6_GPAX_COL, M6_PLAN_COL]).reset_index(drop=True)
df['รหัสนักเรียน'] = df['รหัสนักเรียน'].astype(str).str.strip()
print(f"      หลังกรอง NaN: {len(df)} แถว")

# แผนการเรียน → label สั้น (เพื่อ mapping กับ prediction_data.js เดิม)
PLAN_MAP = {
    'สสวท.': 'สสวท.',
    'วิทยาศาสตร์ คณิตศาสตร์': 'วิทยาศาสตร์ คณิตศาสตร์',
    'อังกฤษ คณิตศาสตร์': 'อังกฤษ คณิตศาสตร์',
    'อังกฤษ ภาษาไทย สังคม': 'อังกฤษ ภาษาไทย สังคม',
    'อังกฤษ ญี่ปุ่น': 'อังกฤษ ญี่ปุ่น',
    'อังกฤษ จีน': 'อังกฤษ จีน',
    'แผนการเรียนการงานอาชีพ': 'แผนการเรียนการงานอาชีพ',
    # mapping จาก new_technic (ชื่อแตกต่าง)
    'วิทยาศาสตร์-คณิตศาสตร์': 'วิทยาศาสตร์ คณิตศาสตร์',
    'ภาษาอังกฤษ-คณิตศาสตร์': 'อังกฤษ คณิตศาสตร์',
    'ภาษาอังกฤษ-ภาษาไทย-สังคมศึกษา': 'อังกฤษ ภาษาไทย สังคม',
    'ภาษาอังกฤษ-ภาษาญี่ปุ่น': 'อังกฤษ ญี่ปุ่น',
    'ภาษาอังกฤษ-ภาษาจีน': 'อังกฤษ จีน',
}

# ───────────────────────────────────────────────
# 2.  Pearson Mean-Adjusted CF
# ───────────────────────────────────────────────
print("[2/5] รัน Pearson Mean-Adjusted CF")

# ใช้ข้อมูลทั้งหมดเป็น training data (leave-one-out style)
# train_X = feature ม.3 ของคนอื่น, train_y = GPAX_M6 และ แผน ม.6 ของคนอื่น
X = df[M3_FEAT_COLS].values.astype(float)        # (N, 9)
y_gpax = df[M6_GPAX_COL].values.astype(float)   # (N,)
y_plan = df[M6_PLAN_COL].values                  # (N,)
ids = df['รหัสนักเรียน'].values                  # (N,)

K = 15  # Best-k จาก notebook (Pearson CV-MAE = 0.3340)

def pearson_sim_row(u_vec, V_mat):
    """คำนวณ Pearson Correlation ระหว่าง u_vec (1xF) กับทุก row ใน V_mat (NxF)"""
    u = u_vec - u_vec.mean()
    V = V_mat - V_mat.mean(axis=1, keepdims=True)
    dot  = V @ u
    norm_u = np.linalg.norm(u)
    norm_V = np.linalg.norm(V, axis=1)
    denom = norm_u * norm_V
    sim = np.where(denom > 1e-10, dot / denom, 0.0)
    return sim

global_gpax_mean = y_gpax.mean()

results = {}  # student_id → dict

print(f"      ประมวลผล {len(ids)} นักเรียน (k={K})...")
for i in range(len(ids)):
    sid = ids[i]
    u_vec = X[i]              # feature ม.3 ของนักเรียน i
    u_mean = u_vec.mean()     # mean ม.3 ของ u

    # train = ทุกคนยกเว้น i
    mask = np.arange(len(ids)) != i
    V_mat   = X[mask]
    v_gpax  = y_gpax[mask]
    v_plan  = y_plan[mask]

    # คำนวณ Pearson similarity
    sim = pearson_sim_row(u_vec, V_mat)

    # mean ม.3 ของ neighbors
    v_mean = V_mat.mean(axis=1)   # mean ม.3 ของแต่ละ neighbor (ใช้เป็น proxy)

    # เรียง similarity และเลือก top-K (positive only)
    order = np.argsort(sim)[::-1]
    top_k_idx = []
    for j in order:
        if sim[j] > 0:
            top_k_idx.append(j)
            if len(top_k_idx) >= K:
                break

    # ─── ทำนาย GPAX ม.6 ───
    if len(top_k_idx) == 0:
        pred_gpax = global_gpax_mean
    else:
        tk = np.array(top_k_idx)
        w  = sim[tk]
        g_v = v_gpax[tk]
        v_m = v_mean[tk]
        # Pearson Mean-Adjusted: μ_u + Σ(w*(g_v - v_mean)) / Σ|w|
        denom = np.sum(np.abs(w))
        pred_gpax = u_mean + np.sum(w * (g_v - v_m)) / denom if denom > 0 else global_gpax_mean
        pred_gpax = float(np.clip(pred_gpax, 0.0, 4.0))

    # ─── ทำนายแผนการเรียน (probability ≈ weighted vote) ───
    plan_scores = {}
    if len(top_k_idx) == 0:
        # fallback: uniform
        for p in set(y_plan):
            plan_scores[p] = 1.0
    else:
        tk = np.array(top_k_idx)
        for j, idx in enumerate(tk):
            p = v_plan[idx]
            plan_scores[p] = plan_scores.get(p, 0.0) + max(sim[idx], 0.0)

    # normalize เป็น softmax-like probability
    if plan_scores:
        total = sum(plan_scores.values())
        if total > 0:
            plan_scores = {p: v / total for p, v in plan_scores.items()}

    # เรียง 3 อันดับแรก
    top3 = sorted(plan_scores.items(), key=lambda x: -x[1])[:3]
    # normalize 3 อันดับ (อาจไม่ถึง 100%)
    top3_norm = [[PLAN_MAP.get(p, p), round(float(pr), 4)] for p, pr in top3]

    results[sid] = {
        'pred_gpax': round(float(pred_gpax), 4),
        'plans': [[p, round(float(pr), 4)] for p, pr in top3_norm]
    }

print(f"      เสร็จสิ้น: {len(results)} นักเรียน")

# ───────────────────────────────────────────────
# 3.  คำนวณ predicted GPAX per plan (สำหรับแสดงใน card)
# ───────────────────────────────────────────────
print("[3/5] คำนวณ predicted GPAX ต่อแผนการเรียน")

# GPAX เฉลี่ยต่อแผนการเรียน (จาก training data)
plan_gpax_means = {}
for p in df[M6_PLAN_COL].unique():
    mask = df[M6_PLAN_COL] == p
    plan_gpax_means[p] = float(df.loc[mask, M6_GPAX_COL].mean())

# ───────────────────────────────────────────────
# 4.  สร้าง grade_prediction_data.js
# ───────────────────────────────────────────────
print("[4/5] สร้าง grade_prediction_data.js")

meta = {
    "model":     "Pearson Mean-Adjusted Collaborative Filtering",
    "version":   "pearson-1.0",
    "updated":   "2026-11-05",
    "placeholder": False,
    "features":  ["GPAX_M3"] + [f"{k} เฉลี่ย_M3" for k in SUBJ_KEYS],
    "best_k":    K,
    "note":      f"ใช้ Pearson Correlation (k={K}) ทำนายจาก GPAX และเกรดเฉลี่ยรายวิชา ม.3 ทั้ง 8 กลุ่มสาระ | MAE ≈ 0.334 (5-Fold CV)"
}

out = {"meta": meta, "predictions": results}

js_content = (
    "// สร้างโดย tools/make_grade_prediction_data.py (Pearson Mean-Adjusted CF)\n"
    "window.GRADE_PRED_DB = " + json.dumps(out, ensure_ascii=False) + ";\n"
)

with open(OUT_JS, 'w', encoding='utf-8') as f:
    f.write(js_content)

print(f"      บันทึกแล้ว: {OUT_JS}")
print(f"      ขนาดไฟล์: {os.path.getsize(OUT_JS):,} bytes")

# ───────────────────────────────────────────────
# 5.  สรุป
# ───────────────────────────────────────────────
print("[5/5] สรุป")
sample_id = list(results.keys())[0]
print(f"      ตัวอย่าง ID={sample_id}: pred_gpax={results[sample_id]['pred_gpax']}")
print(f"                             plans={results[sample_id]['plans']}")
print("✅ เสร็จสมบูรณ์!")
