#!/usr/bin/env python3
"""[v7] MEASURE the reference camera: per long take, similarity transform (scale, rotation, translation) between frames 0.5 s apart
(ORB + estimateAffinePartial2D, RANSAC). Output: docs/reference/camera-motion.json
usage: python3 scripts/camera-motion.py ref.mp4 [docs/reference/cuts-v6.json]"""
import sys, json, math, cv2, numpy as np
vid = sys.argv[1]; cuts = json.load(open(sys.argv[2] if len(sys.argv) > 2 else 'docs/reference/cuts-v6.json'))
ts = sorted([0.0] + list(cuts['cut_times'])); shots = [(a, b) for a, b in zip(ts, ts[1:]) if b - a >= 3.0]
cap = cv2.VideoCapture(vid); orb = cv2.ORB_create(1500); bf = cv2.BFMatcher(cv2.NORM_HAMMING, crossCheck=True)
def grab(t):
    cap.set(cv2.CAP_PROP_POS_MSEC, t * 1000); ok, f = cap.read()
    return cv2.cvtColor(cv2.resize(f, (640, 360)), cv2.COLOR_BGR2GRAY) if ok else None
step = int(len(shots) / 40) or 1; rows = []
for a, b in shots[::step][:40]:
    ft = [a + 0.3 + k * 0.5 for k in range(int((b - a - 0.5) / 0.5))]
    if len(ft) < 3: continue
    ims = [grab(t) for t in ft]; sc, rot, tx, ty = [], [], [], []
    for i0, i1 in zip(ims, ims[1:]):
        if i0 is None or i1 is None: continue
        k0, d0 = orb.detectAndCompute(i0, None); k1, d1 = orb.detectAndCompute(i1, None)
        if d0 is None or d1 is None or len(k0) < 30 or len(k1) < 30: continue
        m = sorted(bf.match(d0, d1), key=lambda x: x.distance)[:200]
        if len(m) < 20: continue
        M, inl = cv2.estimateAffinePartial2D(np.float32([k0[x.queryIdx].pt for x in m]), np.float32([k1[x.trainIdx].pt for x in m]), method=cv2.RANSAC, ransacReprojThreshold=2.0)
        if M is None or inl.sum() < 15: continue
        s = math.hypot(M[0, 0], M[1, 0]); sc.append(math.log(s) / 0.5); rot.append(math.degrees(math.atan2(M[1, 0], M[0, 0])) / 0.5); tx.append(M[0, 2] / 0.5 / 640 * 1920); ty.append(M[1, 2] / 0.5 / 360 * 1080)
    if len(sc) >= 2:
        rows.append({'t': round(a, 1), 'len': round(b - a, 1), 'zoom_pct_per_s': round(100 * float(np.median(sc)), 2), 'zoom_jitter_pct': round(100 * float(np.std(sc)), 2),
                     'roll_deg_per_s': round(float(np.median(rot)), 2), 'pan_px_per_s': round(float(np.median(tx)), 1), 'tilt_px_per_s': round(float(np.median(ty)), 1), 'shake_px': round(float(np.std(tx) + np.std(ty)) / 2, 1)})
        print(rows[-1])
z = [r['zoom_pct_per_s'] for r in rows]; sh = [r['shake_px'] for r in rows]; pan = [abs(r['pan_px_per_s']) for r in rows]
summ = {'takes': len(rows), 'zoom_pct_per_s_median': float(np.median(z)), 'zoom_pct_per_s_p25_p75': [float(np.percentile(z, 25)), float(np.percentile(z, 75))],
        'share_pushing_in': round(sum(1 for x in z if x > 0.3) / len(z), 2), 'share_pulling_out': round(sum(1 for x in z if x < -0.3) / len(z), 2),
        'abs_pan_px_per_s_median': float(np.median(pan)), 'shake_px_median': float(np.median(sh))}
print(summ); json.dump({'method': 'ORB+RANSAC similarity, 0.5 s steps, 1920 px basis', 'summary': summ, 'takes': rows}, open('docs/reference/camera-motion.json', 'w'), indent=1)
