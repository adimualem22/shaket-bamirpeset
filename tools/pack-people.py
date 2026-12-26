"""אורז את הפלט של tools/bake-people.mjs לאפליקציה: טקסטורות webp קטנות + אינדקס.
python3 tools/pack-people.py <vrm-avatar-maker checkout> <bake output> models/p"""
import gzip, json, os, shutil, struct, sys
import numpy as np
from PIL import Image
SRC, RAW, OUT = sys.argv[1:4]; TEX = SRC + '/web/assets/textures/'; MASK = SRC + '/web/assets/masks/'
shutil.rmtree(OUT, ignore_errors=True); os.makedirs(OUT)
idx = json.load(open(RAW + '/raw-index.json')); made = {}

def dat(path):
    b = gzip.open(path).read(); n = struct.unpack('<I', b[:4])[0]; h = json.loads(b[4:4 + n]); T = dict(Int16Array='<i2', Int8Array='i1', Uint16Array='<u2', Uint8Array='u1', Uint32Array='<u4')
    return h, {k: np.frombuffer(b, T[t], c, 4 + n + o) for k, (o, c, t) in h['L'].items()}

def tex(name, size, q=80, hair=False):
    if name in made: return made[name]
    im = Image.open(TEX + name); im = im.convert('RGBA' if im.mode in ('RGBA', 'LA', 'P') else 'RGB'); s = min(1, size / max(im.size)); im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
    if hair:  # שיער: מיישרים כהות של אזורים שלמים (קצוות שחורים), ומשאירים את השערות עצמן
        a = np.asarray(im.convert('RGBA')).astype(np.float32); al = a[..., 3] / 255; lum = a[..., :3] @ np.array([.3, .59, .11], np.float32); sg = max(im.size) / 14
        bl = lambda x: np.asarray(Image.fromarray(x.astype(np.float32), 'F').resize((max(2, round(x.shape[1] / sg)), max(2, round(x.shape[0] / sg))), Image.BOX).resize((x.shape[1], x.shape[0]), Image.BICUBIC)); loc = bl(lum * al) / np.maximum(bl(al), .02); m = (lum * al).sum() / max(al.sum(), 1); k = np.clip((m / np.maximum(loc, 2)) ** .8, .5, 4); a[..., :3] = np.clip(a[..., :3] * k[..., None], 0, 255); im = Image.fromarray(a.astype(np.uint8), 'RGBA')
    f = os.path.splitext(name)[0] + '.webp'; im.save(f'{OUT}/{f}', quality=q, method=6, alpha_quality=85, exact=True); made[name] = f; return f

SIZE = dict(outfit=768, top=640, bottom=640, shoes=384, hair=640, beard=512, moustache=256, eyebrows=256, eyelashes=256, teeth=128, eyes=512, hat=384, glasses=512)
for sex in 'mf':
    for f in ('head', 'body'): shutil.copy(f'{RAW}/{f}_{sex}.dat', OUT)
    for id, it in idx[sex]['items'].items():
        shutil.copy(f'{RAW}/{id}_{sex}.dat', OUT)
        if not it['t']: continue
        src = it['t']; it['t'] = tex(src, SIZE[it['k']], hair=it['k'] == 'hair')
        # בהירות ממוצעת (ליניארית) לכל רכיב: הצביעה באפליקציה שומרת על קפלים ודוגמה
        h, a = dat(f'{RAW}/{id}_{sex}.dat'); im = np.asarray(Image.open(f"{OUT}/{it['t']}" if it['k'] == 'hair' else TEX + src).convert('RGBA').resize((256, 256), Image.BILINEAR)) / 255.; q = h['q']
        uv = a['u'].reshape(-1, 2) / 65535 * np.array(q['us']) + np.array(q['um']); tri = uv[a['i'].reshape(-1, 3)]; rng = np.random.default_rng(1); w = rng.dirichlet((1, 1, 1), (len(tri), 6)); p = np.einsum('tsk,tkd->tsd', w, tri).reshape(-1, 2) % 1
        px = im[np.clip(((1 - p[:, 1]) * 256).astype(int), 0, 255), np.clip((p[:, 0] * 256).astype(int), 0, 255)]; px3 = im[np.clip((p[:, 1] * 256).astype(int), 0, 255), np.clip((p[:, 0] * 256).astype(int), 0, 255)]
        lin = lambda x: (x[:, :3] ** 2.2) @ np.array([.2126, .7152, .0722]); comp = np.repeat(a['c'][a['i'].reshape(-1, 3)[:, 0]], 6) if 'c' in a else np.ones(len(p), int); it['lum'] = []
        for c in (0, 1, 2):
            m = (comp == c) & (px[:, 3] > .5); it['lum'].append(round(float(lin(px[m]).mean()), 4) if m.sum() > 5 else 0)
        area = np.linalg.norm(np.cross(np.c_[tri[:, 1] - tri[:, 0], np.zeros(len(tri))], np.c_[tri[:, 2] - tri[:, 0], np.zeros(len(tri))]), axis=1)
for s in ('caucasian', 'african'):
    for g in ('male', 'female'): tex(f'skin_young_{s}_{g}.jpg', 1024, 82)
for e in ('brown', 'green', 'blue', 'grey'): tex(f'eye_{e}.jpg', 512)
for m, sz in (('beard', 1024), ('lips', 1024)):
    im = Image.open(f'{MASK}mask_{m}.png').convert('L').resize((sz, sz), Image.LANCZOS); o = Image.new('RGBA', im.size, (255, 255, 255, 0)); o.putalpha(im); o.save(f'{OUT}/mask_{m}.webp', quality=60, alpha_quality=80, method=6)
json.dump(idx, open(f'{OUT}/index.json', 'w'), separators=(',', ':'))
sz = {f: os.path.getsize(f'{OUT}/{f}') for f in os.listdir(OUT)}; print('files', len(sz), 'total KB', sum(sz.values()) // 1024, 'webp KB', sum(v for k, v in sz.items() if k.endswith('.webp')) // 1024)
print(sorted(((v // 1024, k) for k, v in sz.items() if k.endswith('.webp')), reverse=True)[:14])
