"""תמונות אמיתיות של השחקנים, מכל רקע -> קובץ אחד שנטען בעורך הדמות ונשמר רק בטלפון.
python3 tools/pack-ours.py <isnet-general-use.onnx> <תיקייה> <פלט.photos.json>
בתיקייה: m_idle.jpg, m_back.jpg, f_win.jpg ... ואופציונלי info.json: {"m":{"tall":1.8,"marks":{"Neck":[x,y]},"scale":{"win":1.0}}}
הריפו ציבורי: את התמונות ואת הפלט לא מכניסים אליו אף פעם. רק הרקע נחתך, האדם עצמו לא משתנה."""
import base64, io, json, os, sys
import cv2, numpy as np, onnxruntime as ort
from PIL import Image, ImageOps
model, src, dst = sys.argv[1:4]
net = ort.InferenceSession(model, providers=['CPUExecutionProvider']); inp = net.get_inputs()[0].name
info = json.load(open(os.path.join(src, 'info.json'))) if os.path.exists(os.path.join(src, 'info.json')) else {}

def mask(rgb):
    x = cv2.resize(rgb, (1024, 1024), interpolation=cv2.INTER_AREA).astype(np.float32); x = x / max(x.max(), 1e-6) - .5
    y = net.run(None, {inp: x.transpose(2, 0, 1)[None]})[0][0, 0]; y = (y - y.min()) / (y.max() - y.min())
    return y

def cut(rgb):
    H, W = rgb.shape[:2]; y = cv2.resize(mask(rgb), (W, H), interpolation=cv2.INTER_CUBIC)
    n, l, st, _ = cv2.connectedComponentsWithStats((y > .4).astype(np.uint8)); big = 1 + np.argmax(st[1:, 4]); ys, xs = np.where(l == big)
    # סיבוב שני על האדם בלבד, מיושר לריבוע: יותר פרטים בשיער ובאצבעות
    s = int(max(np.ptp(ys), np.ptp(xs)) * 1.12); cx, cy = (xs.min() + xs.max()) // 2, (ys.min() + ys.max()) // 2; P = s
    big_im = cv2.copyMakeBorder(rgb, P, P, P, P, cv2.BORDER_REPLICATE); a0, b0 = cy - s // 2 + P, cx - s // 2 + P
    m2 = cv2.resize(mask(big_im[a0:a0 + s, b0:b0 + s]), (s, s), interpolation=cv2.INTER_CUBIC); full = np.zeros(big_im.shape[:2], np.float32); full[a0:a0 + s, b0:b0 + s] = m2; a = full[P:P + H, P:P + W]
    # יישור הקצה לפי התמונה עצמה
    g = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY).astype(np.float32) / 255; r = max(3, s // 260); box = lambda q: cv2.blur(q, (2 * r + 1, 2 * r + 1)); mg, ma = box(g), box(a); k = (box(g * a) - mg * ma) / (box(g * g) - mg * mg + 1e-4); a = np.clip(box(k) * g + box(ma - k * mg), 0, 1)
    n, l, st, _ = cv2.connectedComponentsWithStats((a > .3).astype(np.uint8)); a *= cv2.dilate((l == 1 + np.argmax(st[1:, 4])).astype(np.uint8), np.ones((5, 5)))
    a = np.clip((a - .16) / .7, 0, 1); return a

def finish(rgb, a, k):
    F = rgb.astype(np.float32); solid = cv2.erode((a > .97).astype(np.uint8), np.ones((5, 5))).astype(np.float32); num = np.zeros_like(F); den = np.zeros(a.shape, np.float32)
    for s, w in ((1.6, 1), (4, .02), (10, .0004)): num += w * cv2.GaussianBlur(F * solid[..., None], (0, 0), s); den += w * cv2.GaussianBlur(solid, (0, 0), s)
    e = ((1 - solid) * np.clip((1 - cv2.erode(a, np.ones((3, 3)))) * 1.5, 0, 1))[..., None]; F = F * (1 - e) + num / np.maximum(den, 1e-7)[..., None] * e
    q = lambda z: cv2.resize(z, None, fx=k, fy=k, interpolation=cv2.INTER_AREA) if k < 1 else z
    al = q(a); C = q(F * a[..., None]) / np.maximum(al, 1e-3)[..., None]; w = (al > .8).astype(np.float32); near = cv2.GaussianBlur(C * w[..., None], (0, 0), 5) / np.maximum(cv2.GaussianBlur(w, (0, 0), 5), 1e-4)[..., None]; C = np.where((al < .05)[..., None], near, C)
    b = io.BytesIO(); Image.fromarray(np.clip(np.dstack([C, al * 255]), 0, 255).astype(np.uint8), 'RGBA').save(b, 'WEBP', quality=88, method=6, exact=True); return b.getvalue()

out = {}
for sex, tall in (('m', 1.8), ('f', 1.68)):
    me = info.get(sex, {}); tall = me.get('tall', tall); poses = {}; ppm = None
    for pose in ('idle', 'back', 'win', 'sad', 'drunk'):
        fn = next((os.path.join(src, f) for f in os.listdir(src) if f.rsplit('.', 1)[0] == f'{sex}_{pose}'), None)
        if not fn: continue
        rgb = np.array(ImageOps.exif_transpose(Image.open(fn)).convert('RGB')); m = max(rgb.shape); rgb = cv2.resize(rgb, None, fx=2600 / m, fy=2600 / m, interpolation=cv2.INTER_AREA) if m > 2600 else rgb
        a = cut(rgb); ys, xs = np.where(a > .5); y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max(); H, W = a.shape
        # בלי ידיים מורמות הגובה בתמונה הוא גובה האדם; אחרת מתקנים ב־scale
        ppm = (y1 - y0) / tall * me.get('scale', {}).get(pose, 1); y0, y1, x0, x1 = max(0, y0 - 8), min(H, y1 + 5), max(0, x0 - 8), min(W, x1 + 9)
        fx = np.where(a[int(y1 - .1 * (y1 - y0)):y1, x0:x1] > .5)[1]; img = finish(rgb[y0:y1, x0:x1], a[y0:y1, x0:x1], min(1, 1400 / (y1 - y0)))
        open(os.path.join(src, f'cut_{sex}_{pose}.webp'), 'wb').write(img)
        poses[pose] = {'w': round((x1 - x0) / ppm, 4), 'h': round((y1 - y0) / ppm, 4), 'ax': round(float(fx.min() + fx.max()) / 2 / (x1 - x0), 4), 'img': 'data:image/webp;base64,' + base64.b64encode(img).decode()}; print(sex, pose, {k: v for k, v in poses[pose].items() if k != 'img'}, len(img) // 1024, 'KB')
    if poses:
        s = tall / (1.8 if sex == 'm' else 1.72); base = {'Head': 1.57, 'Neck': 1.465, 'Hips': .9, 'Eye.L': 1.658} if sex == 'm' else {'Head': 1.535, 'Neck': 1.425, 'Hips': .9, 'Eye.L': 1.589}
        out[sex] = {'tall': tall, 'marks': {**{k: [0, round(v * s, 3)] for k, v in base.items()}, **me.get('marks', {})}, 'poses': poses}
json.dump({'kind': 'shaket-photos', 'v': 1, 'people': out}, open(dst, 'w')); print(os.path.getsize(dst) // 1024, 'KB')
