"""לבושים של אותו אדם על רקע ירוק -> קובץ פרטי אחד (.photos.json) לטעינה בעורך הדמות, עם מסכות לצביעת בגד ושיער.
python3 tools/pack-outfits.py <plan.json> <פלט.photos.json>
plan: {"f":{"tall":1.68,"marks":{...},"face":[cx,cy,rx,ry],"hairY":800,"skip":[[[x,y],...]],"outfits":[
  {"id":"summer","name":"שמלת קיץ","idle":"a.jpg","back":"b.jpg","backDye":{...},"dye":{"y":[600,2100],"lum":[60,256],"rb":0.36,"not":[[[x,y],...]]}}]}}
המידות בפיקסלים של המקור. בלי dye = הבגד לא נצבע. הריפו ציבורי: תמונות, plan ופלט לא נכנסים אליו."""
import base64, io, json, os, sys
import cv2, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cutout import key
plan = json.load(open(sys.argv[1])); base = os.path.dirname(os.path.abspath(sys.argv[1])); LUM = lambda i: i[..., 2] * .299 + i[..., 1] * .587 + i[..., 0] * .114
def uri(im, mode, q, **k): b = io.BytesIO(); Image.fromarray(im, mode).save(b, 'WEBP', quality=q, method=6, **k); return 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()
def hair(im, P):
    L = cv2.GaussianBlur(LUM(im), (0, 0), 1.2); m = np.clip((92 - L) / 34, 0, 1); cx, cy, rx, ry = P['face']; H, W = L.shape; yy, xx = np.mgrid[:H, :W]
    m *= np.clip((((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2 - 1) * 6, 0, 1); m[P['hairY']:] = 0; g = P.get('glasses')
    if g: m[g[1]:g[3], g[0]:g[2]] = 0
    for c in P.get('cut', []): m[c[1]:c[3], c[0]:c[2]] = 0 # קפלי בד כהים שאינם שיער
    k = P.get('neck') # צל על הצוואר הוא לא שיער
    if k: m[k[1]:k[3], k[0]:k[2]] *= np.clip((40 - L[k[1]:k[3], k[0]:k[2]]) / 12, 0, 1)
    return m
def cloth(im, o, P):
    d = o['dye']; s = cv2.bilateralFilter(im.astype(np.uint8), 7, 24, 5).astype(np.float32); L = LUM(s); rb = s[..., 2] - s[..., 0]; lo, hi = d.get('lum', [34, 256])
    m = np.clip((L - lo) / 14, 0, 1) * (L < hi) * np.clip((d.get('rb', .36) - rb / np.maximum(s[..., 2], 20)) / .06, 0, 1) * np.clip((rb + 45) / 15, 0, 1); m[:d['y'][0]] = 0; m[d['y'][1]:] = 0
    # צל צהוב ליד הכוס הוא עדיין בד
    for x0, y0, x1, y1 in P.get('loose', []): m[y0:y1, x0:x1] = np.clip((L[y0:y1, x0:x1] - lo) / 14, 0, 1)
    cut = np.zeros(m.shape, np.uint8)
    for p in P.get('skip', []) + d.get('not', []): cv2.fillPoly(cut, [np.array(p, np.int32)], 1) # מצולעים שלא צובעים: כוס, חולצה פנימית, ז'קט
    m[cut > 0] = 0
    b = (m > .5).astype(np.uint8); n, l, st, _ = cv2.connectedComponentsWithStats(b); m *= np.isin(l, [i for i in range(1, n) if st[i, 4] > 900]) | (b == 0)
    hole = cv2.morphologyEx((m * 255).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((9, 9))); return cv2.GaussianBlur(hole.astype(np.float32) / 255, (0, 0), 1)
out = {}
for sex, P in plan.items():
    outs = []; src = {}; 
    for o in P['outfits']: src[o['id']] = cv2.imread(os.path.join(base, o['idle']))
    B = {**P.get('back', {}), 'face': [0, 0, 1, 1], 'hairY': P.get('back', {}).get('hairY', P['hairY'])}; lit = [o for o in P['outfits'] if o.get('back') and not o.get('dark')] # מהגב: בלי פנים וכוס
    bavg = np.mean([hair(cv2.imread(os.path.join(base, o['back'])).astype(np.float32), B) for o in lit], 0) if lit else None
    ok = [i for i, o in enumerate(P['outfits']) if not o.get('dark')]; avg = np.mean([hair(src[P['outfits'][i]['id']].astype(np.float32), P) for i in ok], 0); ppm = None
    for o in P['outfits']:
        poses = {}
        for pose in ('idle', 'back', 'win', 'sad', 'drunk'):
            if pose not in o: continue
            im = src[o['id']] if pose == 'idle' else cv2.imread(os.path.join(base, o[pose])); rgba, a = key(im, P.get('shoesBack' if pose == 'back' else 'shoes')); ys, xs = np.where(a > .5); y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max(); H, W = a.shape
            if pose in ('idle', 'back'): ppm = (y1 - y0) / P['tall'] # בצעד הג'ימיני משנה מעט את המרחק, אז כל תמונה לפי הגובה שלה
            Q, dy, av2 = (B, o.get('backDye'), bavg) if pose == 'back' else (P, o.get('dye'), avg)
            f = im.astype(np.float32); hm = hair(f, Q) if not o.get('dark') else hair(f, Q) * np.clip((av2 - .3) / .3, 0, 1); cm = cloth(f, {'dye': dy}, Q) * (1 - hm) if dy else hm * 0
            x0, x1, y0, y1 = max(0, x0 - 8), min(W, x1 + 9), max(0, y0 - 8), min(H, y1 + 5); k = 1400 / (y1 - y0); fx = np.where(a[int(y1 - .1 * (y1 - y0)):y1, x0:x1] > .5)[1]
            if pose == 'back': fx = np.median(np.where(a[int(y0 + .3 * (y1 - y0)):int(y0 + .6 * (y1 - y0)), x0:x1] > .5)[1]).reshape(1) # מרכז הגוף, כי רגל אחת מקדימה
            c = cv2.cvtColor(rgba[y0:y1, x0:x1], cv2.COLOR_BGRA2RGBA).astype(np.float32); al = c[..., 3:] / 255; q = lambda z: cv2.resize(z, None, fx=k, fy=k, interpolation=cv2.INTER_AREA); A = q(al[..., 0]); C = q(c[..., :3] * al) / np.maximum(A, 1e-3)[..., None]
            w = (A > .8).astype(np.float32); near = cv2.GaussianBlur(C * w[..., None], (0, 0), 5) / np.maximum(cv2.GaussianBlur(w, (0, 0), 5), 1e-4)[..., None]; C = np.where((A < .05)[..., None], near, C)
            M = np.dstack([q(cm[y0:y1, x0:x1]), q(hm[y0:y1, x0:x1]), A * 0]); lin = lambda z: (z / 255) ** 2.2; Y = (lin(C) * [.2126, .7152, .0722]).sum(-1); ref = [float((Y * M[..., i] * A).sum() / max((M[..., i] * A).sum(), 1e-3)) for i in (0, 1)]
            rec = {'w': round((x1 - x0) / ppm, 4), 'h': round((y1 - y0) / ppm, 4), 'ax': round(float(fx.min() + fx.max()) / 2 / (x1 - x0), 4), 'ref': [round(r, 5) for r in ref]}
            rec['img'] = uri(np.clip(np.dstack([C, A * 255]), 0, 255).astype(np.uint8), 'RGBA', 86, exact=True); rec['mask'] = uri((np.clip(M, 0, 1) * 255).astype(np.uint8), 'RGB', 80); poses[pose] = rec
            print(o['id'], pose, {k2: v for k2, v in rec.items() if k2 not in ('img', 'mask')}, len(rec['img']) // 1024, len(rec['mask']) // 1024, 'KB')
        t = Image.open(io.BytesIO(base64.b64decode(poses['idle']['img'].split(',')[1]))); t.thumbnail((110, 170)); outs.append({'id': o['id'], 'name': o['name'], 'dye': bool(o.get('dye')), 'th': uri(np.array(t), 'RGBA', 82), 'poses': poses})
    out[sex] = {'tall': P['tall'], 'marks': P['marks'], 'outfits': outs}
json.dump({'kind': 'shaket-photos', 'v': 2, 'people': out}, open(sys.argv[2], 'w'), ensure_ascii=False); print(os.path.getsize(sys.argv[2]) // 1024, 'KB')
