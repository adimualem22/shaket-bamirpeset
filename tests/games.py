"""משחק 31 משחקים מההתחלה עד הסוף, במגע אמיתי (CDP), ובודק את החוקים.
הרצה: python3 tests/games.py [--shots DIR] [--small] [שמות משחקים]"""
import functools, http.server, json, os, socketserver, sys, threading, time
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
av = sys.argv[1:]; SHOTS = None
if '--small' in av: av.remove('--small'); SMALL = True
else: SMALL = False
if '--shots' in av: i = av.index('--shots'); SHOTS = av[i + 1]; del av[i:i + 2]
KEY = 'shaket-bamirpeset-v1'
GL = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-background-networking']
NOGL = ['--no-sandbox', '--disable-gpu', '--disable-3d-apis', '--disable-background-networking']
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Q, directory=ROOT)); srv.daemon_threads = True
threading.Thread(target=srv.serve_forever, daemon=True).start()
fails = []
def check(n, ok, info=''):
    print('✓' if ok else '✗ FAIL', n, info)
    if not ok: fails.append(n)
VP = (412, 780)
def boot(pw, args, vp=None):
    vp = vp or VP
    b = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=args)
    c = b.new_context(viewport={'width': vp[0], 'height': vp[1]}, has_touch=True, is_mobile=True, service_workers='block')
    st = {'setupDone': True, 'mode': 'free', 'surprises': False, 'players': [{'name': '', 'g': 'm'}, {'name': '', 'g': 'f'}]}
    c.add_init_script(f"if(!localStorage.getItem('{KEY}'))localStorage.setItem('{KEY}',JSON.stringify({json.dumps(st)}))")
    g = c.new_page(); g.errs = []; g.on('pageerror', lambda e: g.errs.append('page: ' + str(e))); g.on('console', lambda m: g.errs.append(m.text[:200]) if m.type == 'error' and 'WebGL' not in m.text and 'vibrate' not in m.text and 'favicon' not in m.text else None)
    g.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html'); g.wait_for_function("window.__shaketDebug && __shaketDebug.d3.status !== 'loading'", timeout=60000)
    g.cdp = c.new_cdp_session(g); return b, g
def shot(g, n):
    if SHOTS: g.screenshot(path=os.path.join(SHOTS, n + '.png'))
def touch(g, kind, pts): g.cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [{'x': x, 'y': y, 'id': i} for i, x, y in pts]})
D = lambda g, e: g.evaluate('__shaketDebug.ctx.dbg' + e)
def tap(g, t, **k): g.get_by_text(t, **k).first.tap(timeout=15000)
def ready(g): g.wait_for_selector('.pass .btn.primary', timeout=15000); g.locator('.pass .btn.primary').tap(); g.wait_for_timeout(150)
def drank(g):  # מסך "שתו"
    g.wait_for_selector('.overlay:not(.closing)', timeout=40000); g.wait_for_timeout(250); t = g.locator('.overlay').last.inner_text(); g.get_by_text('שתינו! המשך').last.tap(); g.wait_for_timeout(450); return t
def overflow(g, n):
    r = g.evaluate("()=>{const m=document.querySelector('.groot');return [m.scrollWidth>m.clientWidth+1,document.documentElement.scrollWidth>innerWidth+1]}"); check(f'{n}: לא גולש לצדדים', not any(r), r)
def start(g, i, label): g.evaluate(f"__shaketDebug.startGame('{i}')"); g.wait_for_timeout(250); shot(g, i + '-0'); tap(g, label); g.wait_for_timeout(300)
def finished(g, i):
    drank(g); g.wait_for_selector('.end3d', timeout=15000); check(f'{i}: מגיע לסוף ולמסך הסיום', True)

def brim(g):
    start(g, 'brim', 'מוזגים 🍺'); rect = lambda p: g.evaluate(f"()=>{{const r=document.querySelectorAll('.pad')[{1 - p}].getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}}")
    # סיבוב 1: שחקן 1 עוזב ראשון
    def hold(): 
        a, b2 = rect(0), rect(1); touch(g, 'touchStart', [(0, *a)]); touch(g, 'touchStart', [(0, *a), (1, *b2)]); g.wait_for_timeout(150); return a, b2
    a, b2 = hold(); check('עד הקצה: מתחיל רק כששניהם מחזיקים', D(g, '.phase') == 'run'); g.wait_for_function("__shaketDebug.ctx.dbg.level>0.6", timeout=60000); shot(g, 'brim-1'); touch(g, 'touchEnd', [(0, *a)]); t = drank(g); check('עד הקצה: הראשון שעזב שותה', 'עזבת כשהכוס' in t, t.replace('\n', ' ')[:80]); touch(g, 'touchEnd', [])
    g.wait_for_timeout(300); hold(); g.wait_for_function("__shaketDebug.ctx.dbg.phase==='spill'", timeout=90000); g.wait_for_timeout(250); shot(g, 'brim-2'); touch(g, 'touchEnd', []); t = drank(g); check('עד הקצה: נשפך = שניכם', t.count('חמדנים') == 2)
    g.wait_for_timeout(300); a, b2 = hold(); g.wait_for_timeout(700); touch(g, 'touchEnd', [(0, *a)]); drank(g); touch(g, 'touchEnd', []); finished(g, 'עד הקצה')
def poison(g):
    start(g, 'poison', 'מתחילים ☠️')
    for r in range(2):
        for pick in (2, 6): ready(g); g.locator('.glass').nth(pick).tap(); g.wait_for_timeout(1100 if pick == 6 else 1300)
        ready(g); 
        if r == 0: shot(g, 'poison-1'); overflow(g, 'כוס מורעלת')
        me = 6 if r == 0 else 2
        # בסיבוב הראשון הפותח שותה אחרי כוס נקייה של השני; תמיד הפותח המקורי נופל
        seq = [0, 1, 6] if r == 0 else [0, 2 if False else 1, 3, 6]
        for i in seq:
            g.wait_for_function("!document.querySelector('.glasses').classList.contains('lock')", timeout=15000); g.locator('.glass').nth(i).tap(); g.wait_for_timeout(1500)
        shot(g, 'poison-2') if r == 0 else None
        t = drank(g); check('הכוס המורעלת: מי שנפל שותה', 'רעל' in t)
        if r == 0 or g.get_by_text('עוד סיבוב ☠️').count(): tap(g, 'עוד סיבוב ☠️')
    if not g.locator('.end3d').count():
        if g.locator('.pass').count():  # תיקו 1:1, סיבוב מכריע
            for pick in (2, 6): ready(g); g.locator('.glass').nth(pick).tap(); g.wait_for_timeout(1300)
            ready(g); g.locator('.glass').nth(2).tap(); drank(g)
    finished(g, 'הכוס המורעלת')
def horses(g):
    start(g, 'horses', 'להמר 🐎')
    for r in range(3):
        rows = g.locator('.horse-row'); rows.nth(1).tap(); g.get_by_text('3', exact=True).last.tap(); g.locator('.groot > .btn.primary').tap(); g.wait_for_timeout(200)
        if r == 0: check('סוסים: סוס תפוס חסום', g.locator('.horse-row').nth(1).is_disabled()); 
        g.locator('.horse-row').nth(3).tap(); shot(g, 'horses-1') if r == 0 else None; g.locator('.groot > .btn.primary').tap(); g.wait_for_timeout(6500)
        if r == 0: shot(g, 'horses-2'); overflow(g, 'מרוץ')
        ok = g.evaluate("import('./js/games/horses.js').then(m=>{const d=__shaketDebug.ctx.dbg;const r=m.raceResult(d.rank,d.bets);return [r.sips,d.rank[d.bets[r.w].horse]<d.rank[d.bets[r.l].horse]]})"); check('סוסים: הסוס הטוב מנצח, קופה מלאה', ok[1] and ok[0] in (5, 6), ok); drank(g); g.wait_for_timeout(200)
        if g.locator('.overlay').count(): break
    finished(g, 'מרוץ סוסים')
def roulette(g):
    start(g, 'roulette', 'לסובב 🥃')
    for r in range(3):
        g.wait_for_function("[...document.querySelectorAll('.groot .btn')].some(b=>b.textContent.includes('מרימים')&&!b.disabled)", timeout=15000); shot(g, 'roulette-1') if r == 0 else None
        if r == 0: overflow(g, 'רולטה'); tap(g, 'משלמים שלוק'); check('רולטה: אי אפשר להחזיר העברה', g.get_by_text('אין ברירה').is_disabled())
        while True:
            g.wait_for_function("!!document.querySelector('.overlay')||[...document.querySelectorAll('.groot .btn')].some(b=>b.textContent.includes('מרימים')&&!b.disabled)", timeout=15000)
            if g.locator('.overlay').count(): break
            tap(g, 'מרימים את הכוס'); g.wait_for_timeout(1300)
            if g.locator('.shot.boom').count() and r == 0: shot(g, 'roulette-2')
            g.wait_for_timeout(1500)
        t = drank(g); 
        if r == 0: check('רולטה: מי שהעביר משלם', 'על העברות' in t); check('רולטה: הטעונה שותה קופה', 'כל הקופה' in t)
        g.wait_for_timeout(200)
        if g.locator('.overlay').count(): break
    finished(g, 'רולטה')
def mines(g):
    bad = g.evaluate("import('./js/games/mines.js').then(m=>{let b=0;for(let k=0;k<3000;k++){const F=m.makeField();if([...F.path].some(i=>F.mines.has(i))||F.mines.size<8)b++;const s=[...F.path].filter(i=>i>=25);const seen=new Set(s);const q=[...s];while(q.length){const a=q.pop();for(const j of F.path)if(!seen.has(j)&&m.near(a,j)){seen.add(j);q.push(j)}}if(![...seen].some(i=>i<5))b++}return b})"); check('מוקשים: תמיד יש דרך (3000 שדות)', bad == 0, bad)
    start(g, 'mines', 'לשדה 💣')
    for run in range(2):
        ready(g); 
        if run == 0: shot(g, 'mines-1'); overflow(g, 'מוקשים')
        g.wait_for_function("document.querySelector('.groot h2')&&/לוחש/.test(document.querySelector('.groot h2').textContent)", timeout=20000)
        r = g.evaluate("()=>{const r=document.querySelector('.mboard').getBoundingClientRect();return [r.x,r.y,r.width,r.height]}"); path = g.evaluate("[...__shaketDebug.ctx.dbg.F.path]"); ms = g.evaluate("[...__shaketDebug.ctx.dbg.F.mines]")
        xy = lambda i: (r[0] + (i % 5 + .5) * r[2] / 5, r[1] + (i // 5 + .5) * r[3] / 6)
        if run == 0:  # בשביל הבטוח: אפס פיצוצים
            touch(g, 'touchStart', [(0, *xy(path[0]))]); [(touch(g, 'touchMove', [(0, *xy(i))]), g.wait_for_timeout(60)) for i in path[1:]]; touch(g, 'touchEnd', []); g.wait_for_timeout(300); shot(g, 'mines-2'); check('מוקשים: שביל בטוח = מעבר נקי', 'נקי' in g.locator('.groot h2').inner_text()); tap(g, 'ממשיכים 💣')
        else:  # ישר על מוקש
            m = max(ms); col = m % 5; pts = [(0, xy(25 + col)[0], xy(25 + col)[1])]; touch(g, 'touchStart', pts); g.wait_for_timeout(60); touch(g, 'touchMove', [(0, *xy(m))]); g.wait_for_timeout(100); check('מוקשים: דריכה על מוקש מתפוצצת', g.locator('.mcell.boom').count() >= 1); touch(g, 'touchEnd', []); shot(g, 'mines-3'); t = drank(g) if False else None; g.wait_for_selector('.overlay', timeout=60000); t = drank(g); check('מוקשים: שניכם שותים', t.count('פיצוץ') + t.count('פיצוצים') + t.count('לא עברתם') >= 2, t.replace('\n', ' ')[:90])
    finished(g, 'שדה מוקשים')
def wire(g):
    start(g, 'wire', 'מתחשמלים ⚡')
    for run in range(2):
        ready(g); g.wait_for_timeout(300); P = D(g, '.P'); x, y = 200, 420; touch(g, 'touchStart', [(0, x, y)]); 
        if run == 0: shot(g, 'wire-1'); overflow(g, 'קיר חשמלי'); touch(g, 'touchMove', [(0, x + 60, y)]); touch(g, 'touchMove', [(0, x + 120, y)]); g.wait_for_timeout(120); shot(g, 'wire-2'); check('קיר: יציאה הצידה = נגיעה', '⚡ 1' in g.locator('.kit-score').inner_text()); touch(g, 'touchEnd', []); touch(g, 'touchStart', [(0, x, y)])
        cx, cy = x, y; last = P[0]
        for q in range(4, len(P), 4):
            cx += P[q][0] - last[0]; cy += P[q][1] - last[1]; last = P[q]; touch(g, 'touchMove', [(0, cx, cy)])
            if D(g, '') is None or (q > 400 and g.evaluate("document.querySelector('.kit-score')?.innerText.includes('✔')")): break
        touch(g, 'touchEnd', []); g.wait_for_timeout(200); s = g.locator('.kit-score').inner_text(); check('קיר: מעקב אחרי המסלול מגיע לסוף', '✔' in s, s.replace('\n', ' '))
        if run == 0: tap(g, 'ממשיכים ⚡')
    t = drank(g); check('קיר: מי שנגע שותה', 'נגיעות' in t); g.wait_for_selector('.end3d', timeout=15000); check('הקיר החשמלי: מגיע לסוף ולמסך הסיום', True)
def hotcold(g, tag=''):
    start(g, 'hotcold', 'מתחילים 🔥'); hands = {'x': .0, 'y': 1.12, 'z': .1}; knee = {'x': .1, 'y': .5, 'z': .05}
    for run in range(2):
        ready(g); g.wait_for_selector('.hc-lay'); g.wait_for_timeout(900); at = lambda p: g.evaluate('p=>{const q=__shaketDebug.ctx.dbg.at(p);return [q.x,q.y]}', p)
        if run == 0: shot(g, 'hotcold-1' + tag); overflow(g, 'חם־קר')
        neck = {'x': 0, 'y': 1.485, 'z': .03} if tag else g.evaluate("()=>{const W=__shaketDebug.d3.W;const p=W.players[W.opt.p];const v=p.root.position.clone();p.bones[p.by.Neck].getWorldPosition(v);const n=v.y;p.bones[p.by.Head].getWorldPosition(v);return {x:v.x,y:(n+v.y)/2,z:v.z+.05}}")
        if not tag:
            z = g.evaluate("()=>{const W=__shaketDebug.d3.W;const p=W.players[W.opt.p];const v=p.root.position.clone();const pos=n=>{p.bones[p.by[n]].getWorldPosition(v);return {x:v.x,y:v.y,z:v.z+.1}};const test=(q)=>{const s=W.soloPoint(q);const h=W.soloHit(s.x,s.y);return h?(h.zone||'ok'):'miss'};const hp=pos('Hips'),nk=pos('Neck');return {sex:p.sex,groin:test({...hp,y:hp.y+.02}),chest:test({...nk,y:nk.y-.17}),belly:test({...hp,y:hp.y+.15}),face:test({...nk,y:nk.y+.22}),shin:test({...pos('LowerLeg.L'),z:.05}),hand:test(pos('Hand.L'))}}")
            exp = {'groin': 'private', 'chest': 'private' if z['sex'] == 'f' else 'ok', 'belly': 'ok', 'face': 'ok', 'shin': 'ok', 'hand': 'ok'}; check('חם־קר: אזורים על הגוף', all(z[k] == v for k, v in exp.items()), z)
        g.touchscreen.tap(*at(neck)); g.wait_for_timeout(250); check(f'חם־קר{tag}: הצוואר חסום במרפסת', 'שמור לחדר' in g.locator('.toast').inner_text() and g.locator('.hc-dot').count() == 0, g.locator('.toast').inner_text())
        # הדמויות בגבהים שונים: הנקודות נלקחות מהשלד
        bone = lambda n: g.evaluate("n=>{const W=__shaketDebug.d3.W;const p=W.players[W.opt.p];const v=p.root.position.clone();p.bones[p.by[n]].getWorldPosition(v);return {x:v.x,y:v.y,z:v.z}}", n)
        if tag: face = {'x': .1, 'y': 1.72, 'z': .08}; low = {'x': .1, 'y': .6, 'z': .05}; knee = {'x': .1, 'y': .5, 'z': .05}
        else: e = bone('Eye.L'); face = {'x': e['x'], 'y': e['y'] - .03, 'z': e['z'] + .02}; k1 = bone('LowerLeg.L'); low = {**k1, 'y': k1['y'] - .03}; knee = {**k1, 'y': k1['y'] - .1}
        target = face if run == 0 else low
        g.touchscreen.tap(*at(target)); g.wait_for_timeout(200); check(f'חם־קר{tag}: סימון נקודה', g.locator('.hc-dot').count() == 1); tap(g, 'זה המקום'); ready(g); g.wait_for_timeout(900)
        if run == 0:
            g.touchscreen.tap(*at(knee)); g.wait_for_timeout(250); far = g.locator('.hc-meter b').inner_text(); shot(g, 'hotcold-2' + tag); check(f'חם־קר{tag}: רחוק = קר', any(w in far for w in ('קר', 'קפוא')), far); g.touchscreen.tap(*at(target)); g.wait_for_timeout(250); check(f'חם־קר{tag}: מצא', 'בדיוק' in g.locator('.hc-meter b').inner_text()); g.wait_for_timeout(900); d = g.evaluate("()=>{const r=[...document.querySelectorAll('.hc-dot')].pop().getBoundingClientRect();return [r.x+13,r.y+13]}"); q = at(target); check(f'חם־קר{tag}: הנקודה נשארת על הגוף', abs(d[0]-q[0]) < 5 and abs(d[1]-q[1]) < 5, [d, q]); shot(g, 'hotcold-3' + tag); g.locator('.groot .btn.primary').tap(); t = drank(g)
        else:
            for _ in range(6): g.touchscreen.tap(*at(face)); g.wait_for_timeout(120)
            check(f'חם־קר{tag}: שישה ניסיונות ונגמר', 'לא מצאת' in g.locator('.hc-meter b').inner_text()); g.locator('.groot .btn.primary').tap(); drank(g)
    finished(g, 'חם־קר' + tag)

# ---------- 12 המשחקים של גרסה 4.1 ----------
def nxt(g, label): tap(g, label); g.wait_for_timeout(200)
def scale(g):
    u = g.evaluate("import('./js/games/scale.js').then(m=>[0,8,15,40].map(d=>{const r=m.scaleResult(d);return [r.pts,r.guess,r.guide]}))"); check('סקאלה: רחוק יותר = שותים יותר', u == [[4, 0, 0], [3, 1, 0], [2, 2, 0], [0, 3, 2]], u)
    start(g, 'scale', 'מתחילים 🎯')
    for k in range(4):
        ready(g); 
        if k == 0: shot(g, 'scale-1'); overflow(g, 'סקאלה')
        check('סקאלה: הנקודה מוצגת רק לנותן הרמז', g.locator('.scale-dial path[fill="#ffd46b"]').count() == 1) if k == 0 else None
        T = D(g, '.target'); tap(g, 'אמרתי את הרמז'); g.wait_for_timeout(200); hid = g.locator('.scale-dial path[fill="#ffd46b"]').count() == 0; check('סקאלה: הנקודה מוסתרת מהמנחש', hid) if k == 0 else None
        want = T if k in (0, 2) else (T + 45) % 100; r = g.evaluate("()=>{const r=document.querySelector('.scale-dial').getBoundingClientRect();return [r.x,r.y,r.width,r.height]}"); import math; a = want / 100 * math.pi
        x = r[0] + (150 + 100 * math.cos(a)) / 300 * r[2]; y = r[1] + (150 - 100 * math.sin(a)) / 172 * r[3]; touch(g, 'touchStart', [(0, 206, r[1] + r[3] * .5)]); touch(g, 'touchMove', [(0, x, y)]); touch(g, 'touchEnd', []); g.wait_for_timeout(100); tap(g, 'נעולים על זה'); g.wait_for_timeout(400)
        if k == 0: shot(g, 'scale-2'); check('סקאלה: כיוון מדויק = 4 נקודות', '4 נקודות' in g.locator('.groot').inner_text(), g.locator('.groot h2').first.inner_text())
        if k in (1, 3): t = drank(g); check('סקאלה: פספוס גדול משקה את שניהם', 'גם הרמז' in t) if k == 1 else None
        else: g.wait_for_timeout(1900)
        if k < 3: nxt(g, 'ממשיכים 🎯')
    finished(g, 'הסקאלה')
def backdraw(g):
    bad = g.evaluate("""Promise.all([import('./js/games/backdraw.js'),import('./js/data/backdraw.js')]).then(([m,d])=>{let b=[];const dr=(k,it)=>it[Math.floor(Math.random()*it.length)];for(let i=0;i<900;i++){const q=m.options(i%6,dr);const key=q.o.map(x=>x.word||x.k);if(new Set(key).size!==4||q.a<0||q.a>3)b.push(key);if(i%6===2&&new Set(q.o.map(x=>x.fam)).size!==1)b.push('fam');if(i%6===0&&new Set(q.o.map(x=>x.fam)).size!==4)b.push('mix')}d.WORDS.forEach(w=>{if(w.w.length!==4||new Set(w.w).size!==4)b.push(w.w.join())});return b})"""); check('ציור על הגב: תמיד ארבע אפשרויות שונות', not bad, bad[:3])
    start(g, 'backdraw', 'להסתובב ✍️')
    for k in range(6):
        ready(g); shot(g, f'backdraw-{k}') if k in (0, 4) else None; tap(g, 'ציירתי'); ready(g); a = D(g, '.q.a')
        if k == 2: shot(g, 'backdraw-opt'); overflow(g, 'ציור על הגב')
        g.locator('.bd-opt').nth(a if k != 1 else (a + 1) % 4).tap()
        if k == 1: t = drank(g); check('ציור על הגב: טעות משקה את שניהם', 'והציור לא היה ברור' in t)
        else: g.wait_for_timeout(1600)
        if k < 5: nxt(g, 'ממשיכים ✍️')
    finished(g, 'ציור על הגב')
def auction(g):
    txt = g.evaluate("Promise.all([import('./js/data/auction.js'),import('./js/games/auction.js')]).then(([d,m])=>d.default.flatMap(l=>[0,1].map(w=>m.lotText(l.d,w))))"); check('מכירה: כל הטקסטים מתמלאים', not [t for t in txt if any(c in t for c in '{}[]|')], [t for t in txt if any(c in t for c in '{}[]|')][:2])
    start(g, 'auction', 'פותחים את המכירה 🔨'); B = [(3, 1), (2, 2), (0, 4), (5, 0), (1, 0)]
    for k in range(5):
        shot(g, 'auction-0') if k == 0 else None; tap(g, 'מציעים בסתר'); lot = D(g, '.lot'); sh = D(g, '.shield')
        for _ in range(2):
            who = 0 if 'הוא' in g.locator('.pass h2').inner_text() else 1; ready(g)
            for _ in range(B[k][who]): g.locator('.bid-btn').nth(1).tap()
            if k == 0 and who == 0: check('מכירה: ההצעה נספרת', g.locator('.bid-num').inner_text() == '3'); shot(g, 'auction-1'); overflow(g, 'מכירה')
            tap(g, 'סוגר הצעה')
        ready(g); g.wait_for_timeout(1500); shot(g, 'auction-2') if k == 0 else None; g.wait_for_timeout(1700)
        if k == 1: t = drank(g); check('מכירה: אותה הצעה = שניכם משלמים', t.count('הצעתם אותו דבר') == 2); g.wait_for_timeout(200); continue
        w = 0 if B[k][0] > B[k][1] else 1
        if g.locator('.overlay:not(.closing)').count(): t = drank(g); check('מכירה: הזוכה משלם את ההצעה', sh[w] or 'המחיר שהצעת' in t, t.replace('\n', ' ')[:90]) if k in (0, 2) else None
        if k == 0: shot(g, 'auction-3')
        nxt(g, 'לסיום 🔨' if k == 4 else 'לפריט הבא 🔨')
    finished(g, 'מכירה פומבית')
def catmouse(g):
    # חתול שמשתמש ברמזים צריך לתפוס חלק מהפעמים, לא תמיד ולא אף פעם
    rate = g.evaluate("""import('./js/games/catmouse.js').then(m=>{const N=25;let c=0;const G=700;const nb=[...Array(N)].map((_,a)=>[...Array(N).keys()].filter(b=>m.dist(a,b)<=1));const R=a=>a[Math.floor(Math.random()*a.length)];for(let k=0;k<G;k++){const r=[Math.floor(Math.random()*N)];while(r.length<m.STEPS)r.push(R(nb[r[r.length-1]]));let cand=new Set([...Array(N).keys()]);for(let i=0;i<m.STEPS;i++){const gs=i?R([...cand]):12;const d=m.dist(gs,r[i]);if(!d){c++;break}cand=new Set([...cand].filter(x=>m.dist(gs,x)===d).flatMap(x=>nb[x]))}}return c/G})"""); check('חתול ועכבר: מאוזן (תפיסה 35%–85%)', .35 < rate < .85, round(rate, 2))
    start(g, 'catmouse', 'מתחבאים 🐭')
    for k in range(2):
        ready(g); cell = lambda i: g.locator('.cm-cell').nth(i); route = [0, 1, 2, 3, 4, 9]; cell(0).tap(); cell(12).tap(); check('חתול ועכבר: אי אפשר לקפוץ רחוק', len(D(g, '.route')) == 1) if k == 0 else None
        for i in route[1:]: cell(i).tap()
        shot(g, 'catmouse-1') if k == 0 else None; overflow(g, 'חתול ועכבר') if k == 0 else None; tap(g, 'המסלול מוכן'); ready(g)
        if k == 0: cell(24).tap(); g.wait_for_timeout(80); check('חתול ועכבר: רמז מרחק נכון', '8 צעדים' in g.locator('.hc-meter b').inner_text()); cell(20).tap(); cell(2).tap(); shot(g, 'catmouse-2'); t = drank(g); check('חתול ועכבר: תפיסה בזינוק 3', 'בזינוק 3' in t); nxt(g, 'ממשיכים 🐭')
        else: [cell(20).tap() for _ in range(6)]; t = drank(g); check('חתול ועכבר: ברח = החתול שותה', 'לאוויר' in t)
    finished(g, 'חתול ועכבר')
def blindmaze(g):
    bad = g.evaluate("import('./js/games/blindmaze.js').then(m=>{let b=0;for(let k=0;k<1500;k++){const M=m.makeMaze();if(M.path[0]!==M.start||M.path[M.path.length-1]!==M.goal||M.path.some(x=>x==null)||M.path.includes(M.bonus))b++;for(let i=0;i<30;i++)if(m.solve(M.walls,M.start,i).some(x=>x==null))b++}return b})"); check('מבוך: תמיד יש דרך לכל תא', bad == 0, bad)
    start(g, 'blindmaze', 'למבוך 🌀')
    for k in range(2):
        ready(g); g.wait_for_timeout(250); r = g.evaluate("()=>{const r=document.querySelector('.maze').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}"); path = D(g, '.M.path'); cw = D(g, '.cell')
        if k == 0: shot(g, 'maze-1'); overflow(g, 'מבוך'); touch(g, 'touchStart', [(0, *r)]); touch(g, 'touchMove', [(0, r[0], r[1] + cw * 2)]); touch(g, 'touchEnd', []); h1 = D(g, '.hits'); check('מבוך: קיר עוצר ונספר', h1 == 1 and D(g, '.pos.y') < 6, h1); g.wait_for_timeout(500)
        for a, b in zip(path, path[1:]):
            c = D(g, '.pos'); tx, ty = b % 5 + .5, b // 5 + .5; dx, dy = (tx - c['x']) * cw, (ty - c['y']) * cw; touch(g, 'touchStart', [(0, *r)]); 
            if a // 5 == b // 5: touch(g, 'touchMove', [(0, r[0], r[1] + dy)]); touch(g, 'touchMove', [(0, r[0] + dx, r[1] + dy)])
            else: touch(g, 'touchMove', [(0, r[0] + dx, r[1])]); touch(g, 'touchMove', [(0, r[0] + dx, r[1] + dy)])
            touch(g, 'touchEnd', [])
        g.wait_for_timeout(150); check('מבוך: הדרך הנכונה יוצאת', 'יצאתם' in g.locator('.kit-score').inner_text(), g.locator('.kit-score').inner_text().replace('\n', ' ')); g.wait_for_timeout(1500)
        if g.locator('.overlay:not(.closing)').count() and k == 0: drank(g)
        if k == 0: nxt(g, 'ממשיכים 🌀')
    finished(g, 'מבוך עיוור')
def fishing(g):
    u = g.evaluate("import('./js/games/fishing.js').then(m=>{let b=0;for(let i=0;i<2000;i++){const p=m.plan();const a=[...p.fake,p.real];if(a.some((x,k)=>k&&x-a[k-1]<700)||p.real>13500||p.fake.length>3)b++}return [b,m.kilos(100)>m.kilos(700)]})"); check('דייג: נגיסות מרווחות, מהיר = דג גדול', u == [0, True], u)
    start(g, 'fishing', 'זורקים חכה 🎣')
    for i in range(2):
        ready(g); pull = g.locator('.groot > .btn.primary')
        for n in range(5):
            if n == 0 and i == 0: g.wait_for_function("__shaketDebug.ctx.dbg.st==='wait'", timeout=20000); shot(g, 'fishing-1'); overflow(g, 'דייג'); pull.dispatch_event('pointerdown'); g.wait_for_timeout(60); check('דייג: משיכה מוקדמת = הדג ברח', 'סתם נגיסה' in g.locator('.groot h2').inner_text())
            else: g.evaluate("()=>new Promise(r=>{const f=()=>{if(__shaketDebug.ctx.dbg.st==='bite'){document.querySelector('.groot > .btn.primary').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true}));r()}else setTimeout(f,8)};f()})"); g.wait_for_timeout(60); (check('דייג: משיכה בזמן תופסת דג', 'ק״ג' in g.locator('.groot h2').inner_text()), g.wait_for_timeout(250), shot(g, 'fishing-2')) if n == 1 and i == 0 else None
            g.wait_for_function("__shaketDebug.ctx.dbg.st!=='done'||!!document.querySelector('.groot .bigword')", timeout=15000)
        nxt(g, 'לתוצאה 🎣' if i else 'מעבירים את החכה 🎣')
    finished(g, 'הדייג')
PILOT = """()=>{const d=()=>__shaketDebug.ctx.dbg;const go=()=>{const D=d();if(!D||!D.L)return;const L=D.L;const key=D.k;if(go.k!==key){go.k=key;const S=2;const W=50,H=65;const ok=(x,y)=>x>=5.5&&y>=5.5&&x<=94.5&&y<=124.5&&L.o.every(o=>Math.hypot(x-o[0],y-o[1])>10.4);const id=(i,j)=>j*W+i;const st=id(Math.round(L.s[0]/S),Math.round(L.s[1]/S));const gl=id(Math.round(L.g[0]/S),Math.round(L.g[1]/S));const pr={[gl]:gl};const q=[gl];while(q.length){const c=q.shift();const i=c%W,j=(c/W)|0;[[1,0],[-1,0],[0,1],[0,-1]].forEach(([a,b])=>{const x=i+a,y=j+b;if(x<0||y<0||x>=W||y>=H)return;const n=id(x,y);if(pr[n]==null&&ok(x*S,y*S)){pr[n]=c;q.push(n)}})}const p=[];let c=st;if(pr[c]==null){window.__nopath=(window.__nopath||0)+1;go.p=[[L.g[0],L.g[1]]]}else{while(c!==gl){p.push([(c%W)*S,((c/W)|0)*S]);c=pr[c]}p.push(L.g);go.p=p}go.i=0;go.v=null}
 const P=D.pos;while(go.i<go.p.length-1&&Math.hypot(P.x-go.p[go.i][0],P.y-go.p[go.i][1])<3.5)go.i++;if(go.i>2){const s=go.p[0];if(Math.hypot(P.x-s[0],P.y-s[1])<1&&go.i>4)go.i=0}const t=go.p[Math.min(go.p.length-1,go.i)];const l=go.v||{x:P.x,y:P.y,t:performance.now()-16};const n=performance.now();const dt=Math.max(.008,(n-l.t)/1000);const vx=(P.x-l.x)/dt,vy=(P.y-l.y)/dt;go.v={x:P.x,y:P.y,t:n};D.inp.x=Math.max(-1,Math.min(1,(t[0]-P.x)*.07-vx*.035));D.inp.y=Math.max(-1,Math.min(1,(t[1]-P.y)*.07-vy*.035))};window.__pilot=setInterval(go,16)}"""
def tray(g):
    start(g, 'tray', 'מרימים מגש 🟡'); check('מגש: בלי חיישן יש שני מחוונים', g.locator('.tilt').count() == 2); shot(g, 'tray-1'); overflow(g, 'מגש'); g.evaluate(PILOT)
    for k in range(3):
        tap(g, 'מתחילים 🟡'); g.wait_for_timeout(800); shot(g, 'tray-2') if k == 2 else None; g.wait_for_function("/הגעתם|לא הפעם/.test(document.querySelector('.kit-score')?.innerText||'')", timeout=60000); t = g.locator('.kit-score').inner_text(); check(f'מגש {k + 1}: אפשר לעבור', 'הגעתם' in t, t.replace('\n', ' ')); g.wait_for_timeout(1300)
        if g.locator('.overlay:not(.closing)').count() and k < 2: drank(g)
        if k < 2: nxt(g, 'למגש הבא 🟡')
    check('מגש: לכל מגש יש מסלול', not g.evaluate('window.__nopath||0')); g.evaluate('clearInterval(window.__pilot)')
    if '3' and g.locator('.overlay').count() == 0: g.wait_for_selector('.overlay')
    while not g.locator('.end3d').count(): drank(g); g.wait_for_timeout(500)
    # חיישן הטיה: הטלפון מוטה ימינה, הכדור מתגלגל ימינה
    T = "([b,c])=>window.dispatchEvent(new DeviceOrientationEvent('deviceorientation',{alpha:0,beta:b,gamma:c}))"; g.evaluate("__shaketDebug.startGame('tray')"); g.wait_for_timeout(200); g.evaluate(T, [10, 2]); tap(g, 'מרימים מגש 🟡'); check('מגש: עם חיישן אין מחוונים', g.locator('.tilt').count() == 0); tap(g, 'מחזיקים ישר?'); x0 = D(g, '.pos.x'); g.evaluate(T, [10, 9]); g.wait_for_timeout(500); check('מגש: ההטיה מגלגלת את הכדור', D(g, '.pos.x') > x0 + 2, [x0, D(g, '.pos.x')])
def penalty(g):
    u = g.evaluate("import('./js/games/penalty.js').then(m=>[m.kickResult(3,0,.9),m.kickResult(3,1,.9),m.kickResult(0,0,.9),m.kickResult(0,0,.1)])"); check('פנדלים: חוקי הצלה', u == ['save', 'goal', 'goal', 'over'], u)
    start(g, 'penalty', 'לנקודה הלבנה ⚽')
    for turn in range(2):
        ready(g); c = lambda i: g.locator('.pk-cell').nth(i); ks = [3, 4, 5] if turn == 0 else [4, 4, 4]; [c(i).tap() for i in ks]; shot(g, 'penalty-1') if turn == 0 else None; overflow(g, 'פנדלים') if turn == 0 else None; tap(g, 'סגור 🔒'); g.wait_for_timeout(150); [c(1 if turn == 0 else 0).tap() for _ in range(3)]; shot(g, 'penalty-2') if turn == 0 else None; tap(g, 'סגור 🔒'); g.wait_for_timeout(150)
    ready(g); g.wait_for_timeout(1900); shot(g, 'penalty-3'); g.wait_for_selector('.overlay:not(.closing)', timeout=60000); check('פנדלים: התוצאה נכונה (2 מול 0)', sorted(D(g, '.goals')) == [0, 2], D(g, '.goals')); finished(g, 'פנדלים')
def halves(g):
    u = g.evaluate("import('./js/games/halves.js').then(m=>{const sq=[[0,0],[10,0],[10,10],[0,10]];const b=[];for(const k of Object.keys(m.SHAPES)){for(let i=0;i<20;i++){const P=m.SHAPES[k]();if(P.length<4||P.flat().some(x=>!Number.isFinite(x)||Math.abs(x)>62)){b.push(k);break}const a=[Math.random()*20-10,Math.random()*20-10],q=[Math.random()*20-10,30];const s=m.share(P,a,q)+m.share(P,q,a);if(Math.abs(s-100)>.01){b.push(k+' '+s);break}}}return [m.share(sq,[5,-1],[5,11]),m.share(sq,[2,-1],[2,11]),b]})"); check('חצי־חצי: חישוב השטח נכון בכל הצורות', abs(u[0] - 50) < .01 and abs(min(u[1], 100 - u[1]) - 20) < .01 and not u[2], u)
    start(g, 'halves', 'חותכים ✂️')
    for k in range(5):
        for q in range(2):
            g.wait_for_timeout(150); r = g.evaluate("()=>{const r=document.querySelector('.cut').getBoundingClientRect();return [r.x,r.y]}"); c = D(g, '.c'); S = D(g, '.S'); p = D(g, '.turn'); off = 0 if p == 0 else 13
            # שחקן 0 מחפש את החצי בעזרת החישוב, שחקן 1 חותך הצידה
            x = g.evaluate("(off)=>import('./js/games/halves.js').then(m=>{const P=__shaketDebug.ctx.dbg.P;let lo=-60,hi=60;for(let i=0;i<40;i++){const x=(lo+hi)/2;const s=m.share(P,[x,-60],[x,60]);const s2=m.share(P,[-59,-60],[-59,60]);((s>50)===(s2>50))?lo=x:hi=x}return (lo+hi)/2+off})", off); X = r[0] + c[0] + x * S; touch(g, 'touchStart', [(0, X, r[1] + c[1] - 55 * S)]); touch(g, 'touchMove', [(0, X, r[1] + c[1])]); 
            if k == 0 and q == 0: g.wait_for_timeout(80); shot(g, 'halves-1'); overflow(g, 'חצי־חצי')
            touch(g, 'touchMove', [(0, X, r[1] + c[1] + 55 * S)]); touch(g, 'touchEnd', []); g.wait_for_timeout(850 if q == 0 else 300)
        shot(g, 'halves-2') if k == 0 else None; cut = D(g, '.cuts') if k == 0 else None; check('חצי־חצי: המדויק מנצח', abs(cut[0]['s'] - 50) < 1.5 and cut[1]['s'] > cut[0]['s'], [round(z['s'], 1) for z in cut]) if k == 0 else None
        drank(g); g.wait_for_timeout(200)
        if g.locator('.overlay:not(.closing)').count(): break
    finished(g, 'חצי־חצי')
def highlow(g):
    start(g, 'highlow', 'מחלקים קלפים 🃏')
    for k in range(6):
        g.wait_for_timeout(150); want = {0: 3, 1: 1, 2: 6}.get(k, 1); lose = k == 1
        check('גבוה/נמוך: אי אפשר לעצור לפני ניחוש', g.locator('.btn.gold').is_disabled()) if k == 0 else None
        for n in range(want):
            up = g.evaluate("()=>{const d=__shaketDebug.ctx.dbg;const a=d.val(d.cur),b=d.val(d.deck[d.deck.length-1]);if(a===b){d.deck.unshift(d.deck.pop());return null}return b>a}")
            while up is None: up = g.evaluate("()=>{const d=__shaketDebug.ctx.dbg;const a=d.val(d.cur),b=d.val(d.deck[d.deck.length-1]);if(a===b){d.deck.unshift(d.deck.pop());return null}return b>a}")
            tap(g, 'גבוה' if up != lose else 'נמוך', exact=False) if False else g.locator('.groot .row .btn').nth(0 if up != lose else 1).tap(); g.wait_for_timeout(1300)
            if k == 0 and n == 1: shot(g, 'highlow-1'); overflow(g, 'גבוה/נמוך')
        if lose: t = drank(g); check('גבוה/נמוך: טעות = שותים את הקופה', 'על הטעות' in t)
        elif want == 6: t = drank(g); check('גבוה/נמוך: קופה מלאה = 10', '10' in t)
        else: g.locator('.btn.gold').tap(); t = drank(g); check('גבוה/נמוך: עצירה משקה את השני 3', '🥤 3' in t, t.replace('\n', ' ')[:80]) if k == 0 else None
        if k < 5: nxt(g, 'לקלפים 🃏')
    finished(g, 'גבוה או נמוך')
def hockey(g):
    start(g, 'hockey', 'לשולחן 🏒'); g.wait_for_function('__shaketDebug.ctx.dbg.on', timeout=8000); W, H = D(g, '.W'), D(g, '.H'); top = g.evaluate("document.querySelector('.hockey').getBoundingClientRect().top")
    touch(g, 'touchStart', [(0, W / 2, top + H * .8)]); touch(g, 'touchStart', [(0, W / 2, top + H * .8), (1, W / 3, top + H * .2)]); touch(g, 'touchMove', [(0, W * .7, top + H * .2), (1, W * .3, top + H * .9)]); g.wait_for_timeout(500); m = D(g, '.mal'); check('הוקי: שתי אצבעות יחד, וכל אחד נשאר בחצי שלו', m[0]['y'] > H / 2 and m[1]['y'] < H / 2 and abs(m[0]['x'] - W * .7) < 20 and abs(m[1]['x'] - W * .3) < 20, [round(z['x']) for z in m]); shot(g, 'hockey-1'); touch(g, 'touchEnd', [])
    g.evaluate("(()=>{const d=__shaketDebug.ctx.dbg;d.puck.x=d.W/2;d.puck.y=d.H*.62;d.puck.vx=0;d.puck.vy=0;window.__up=0;setInterval(()=>{window.__up=Math.min(window.__up,d.puck.vy)},8)})()"); touch(g, 'touchStart', [(0, W / 2, top + H * .85)]); [(touch(g, 'touchMove', [(0, W / 2, top + H * (.85 - .03 * i))]), g.wait_for_timeout(16)) for i in range(9)]; g.wait_for_timeout(60); up = g.evaluate('window.__up'); check('הוקי: מכה מעיפה את הדיסקית למעלה', up < -150, up); touch(g, 'touchEnd', [])
    for _ in range(6):
        g.wait_for_function("__shaketDebug.ctx.dbg.on||!!document.querySelector('.overlay')", timeout=9000)
        if g.locator('.overlay').count(): break
        g.evaluate("(()=>{const d=__shaketDebug.ctx.dbg;d.mal[1].tx=d.mal[1].x=d.W*.1;d.puck.x=d.W/2;d.puck.y=d.H*.1;d.puck.vx=0;d.puck.vy=-d.H*1.5})()"); g.wait_for_timeout(350); shot(g, 'hockey-2') if _ == 0 else None; check('הוקי: גול נספר', D(g, '.score')[0] >= 1) if _ == 0 else None
    finished(g, 'הוקי שולחן')
def tug(g):
    start(g, 'tug', 'לתפוס את החבל 🪢')
    for k in range(2):
        g.wait_for_function("__shaketDebug.ctx.dbg.st==='run'", timeout=8000); red = False
        for i in range(160):
            st = g.evaluate("[__shaketDebug.ctx.dbg.st,__shaketDebug.ctx.dbg.green,__shaketDebug.ctx.dbg.x]")
            if st[0] != 'run': break
            if st[1] and (red or k or st[2] < .45): g.touchscreen.tap(VP[0] * .7, VP[1] * .8)
            elif not red and k == 0 and st[2] > .1:
                g.wait_for_function('!__shaketDebug.ctx.dbg.green', timeout=8000); g.wait_for_timeout(280); x0 = D(g, '.x')
                if D(g, '.green') is False: g.touchscreen.tap(VP[0] * .7, VP[1] * .8); g.wait_for_timeout(40); red = True; check('חבל: הקשה באדום מחליקה אחורה', D(g, '.x') < x0, [x0, D(g, '.x')]); shot(g, 'tug-2')
            else: g.wait_for_timeout(40)
            if i == 6 and k == 0: shot(g, 'tug-1'); overflow(g, 'חבל')
        t = drank(g); check('חבל: מי שהקיש מנצח', 'נמשכת' in t) if k == 0 else None
    finished(g, 'משיכת חבל')

def bottle(g):
    u = g.evaluate("""import('./js/games/bottle.js').then(m=>{const c=Array(12).fill(0);let last=null,edge=0,rep=0;const n=60000;for(let i=0;i<n;i++){const d=m.stopAngle(last);const s=m.sectorAt(d);if(s===last)rep++;const off=Math.abs((((d%30)+45)%30)-15);if(off>11.01)edge++;c[s]++;last=s}
      const half=m.WHEEL.every((w,i)=>!('p' in w)||(w.p===0)===(i*30>90&&i*30<270));const cnt=k=>m.WHEEL.filter(w=>w.k===k).length;return {min:Math.min(...c)/n*12,max:Math.max(...c)/n*12,edge,rep,half,k:['turn','shot','all','none','kiss'].map(cnt)}})""")
    check('בקבוק: כל הגזרות באותו סיכוי, בלי קו גבול ובלי חזרה', u['min'] > .93 and u['max'] < 1.07 and not u['edge'] and not u['rep'], u); check('בקבוק: התור של כל אחד בצד שלו, וכל הקטגוריות קיימות', u['half'] and u['k'] == [6, 2, 1, 1, 2], u['k'])
    start(g, 'bottle', 'מתחילים 🍾'); seen = {}; bad = []
    for i in range(10):
        g.wait_for_selector('.bw-disc', timeout=9000); g.wait_for_timeout(150)
        if i == 0: shot(g, 'bottle-1'); overflow(g, 'בקבוק'); check('בקבוק: כפתורי היציאה לא מסתירים את הגלגל', g.evaluate("()=>{const c=document.querySelector('.bw-disc').getBoundingClientRect();const R=c.width/2;return [...document.querySelectorAll('.fab-exit')].filter(b=>b.offsetWidth).every(b=>{const q=b.getBoundingClientRect();const x=Math.max(q.left,Math.min(c.x+R,q.right)),y=Math.max(q.top,Math.min(c.y+R,q.bottom));return Math.hypot(x-c.x-R,y-c.y-R)>=R-1})}"))
        # פעם בלחיצה, פעם בהחלקה
        r = g.evaluate("()=>{const r=document.querySelector('.bw-disc').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}")
        if i < 6: want = [3, 9, 5, 1, 7, 4][i]; g.evaluate("w=>{const q=[(w+.5)/12,.2+Math.random()*.6];const o=Math.random;let n=0;Math.random=()=>n<2?q[n++]:(Math.random=o,o())}", want)  # מכוונים כדי לעבור בכל הקטגוריות
        if i % 2: touch(g, 'touchStart', [(0, *r)]); touch(g, 'touchMove', [(0, r[0] + 60, r[1] - 40)]); touch(g, 'touchEnd', [])
        else: g.touchscreen.tap(*r)
        g.wait_for_selector('.bw-sec.hit', timeout=12000)
        # איפה הפקק באמת על המסך, ומה מסומן שם
        z = g.evaluate("""()=>{const c=document.querySelector('.bw-disc').getBoundingClientRect();const k=document.querySelector('.bw-cork').getBoundingClientRect();const dx=k.x+k.width/2-c.x-c.width/2,dy=k.y+k.height/2-c.y-c.height/2;const deg=(Math.atan2(dx,-dy)*180/Math.PI+360)%360;const x=c.x+c.width/2+dx*1.75,y=c.y+c.height/2+dy*1.75;let el=null;document.querySelectorAll('.bw-sec path').forEach(p=>{const m=p.getScreenCTM().inverse();const q=new DOMPoint(x,y).matrixTransform(m);if(p.isPointInFill(q))el=p.parentNode.dataset.i});return {deg,under:+el,hit:+document.querySelector('.bw-sec.hit').dataset.i,say:document.querySelector('.bw-hit').textContent}}"""); k = g.evaluate("i=>import('./js/games/bottle.js').then(m=>m.WHEEL[i].k)", z['hit']); seen[k] = seen.get(k, 0) + 1
        if z['under'] != z['hit']: bad.append(z)
        shot(g, f'bottle-{k}'); g.wait_for_timeout(1500)
        if k in ('all', 'shot'): t = drank(g); w = g.evaluate("i=>import('./js/games/bottle.js').then(m=>m.WHEEL[i].p)", z['hit']); check(f"בקבוק: {z['say']}", t.count("🥃 1") >= (2 if k == 'all' else 1) and ('פטור' in t) == (k == 'shot'), t.replace('\n', ' ')[:110])
        elif k == 'none': s0 = g.evaluate("JSON.stringify(__shaketDebug.state.stats)"); shot(g, 'bottle-none2'); tap(g, 'לסיבוב הבא'); check('בקבוק: אף אחד לא שותה', g.evaluate("JSON.stringify(__shaketDebug.state.stats)") == s0 and not g.locator('.overlay:not(.closing)').count())
        elif k == 'kiss': t = g.locator('.vq').inner_text(); check('בקבוק: נשיקה, בלי צוואר', 'צוואר' not in t and ('נשיק' in t), t); shot(g, 'bottle-kiss2'); tap(g, 'התנשקנו 💋')
        else: tap(g, '💬 אמת' if i % 2 else '🎯 משימה'); g.wait_for_timeout(120); t0 = g.locator('.vq').inner_text(); check('בקבוק: אמת או משימה', len(t0) > 8) if seen[k] == 1 else None; g.locator('.groot .primary.huge').tap()
        g.wait_for_timeout(300)
    check('בקבוק: הפקק תמיד על התוצאה (10 סיבובים)', not bad, bad); check('בקבוק: עברנו בכל הקטגוריות', len(seen) == 5, seen)
    tap(g, 'לתוצאה 🥃'); finished(g, 'סובב את הבקבוק')

if SMALL: VP = (360, 640)
# ---------- משחקי 4.5 ----------
def raw(g, sel): return g.evaluate("s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.x,r.y,r.width,r.height]}", sel)
def lips(g):
    start(g, 'lips', 'לזוז בשקט')
    for k in range(4):
        ready(g); ans = D(g, '.ans')
        if k == 0: shot(g, 'lips-1'); overflow(g, 'שפתיים')
        check('שפתיים: אין סימני תבנית במשפט', '[' not in ans and '{' not in ans, ans); tap(g, 'אמרתי ✋'); ready(g); o = g.locator('.knowme-opt'); check('שפתיים: 4 אפשרויות', o.count() == 4) if k == 0 else None
        if k == 0: shot(g, 'lips-2')
        txt = o.all_inner_texts(); i = txt.index(ans); o.nth(i if k in (0, 2) else (i + 1) % 4).tap(); t = drank(g); check('שפתיים: טעות = המנחש שותה', 'לא קראת נכון' in t) if k == 1 else None
    finished(g, 'שפתיים')
def barman(g):
    r = g.evaluate("import('./js/games/barman.js').then(m=>[m.match(m.mix([3,2,0,1]),m.mix([3,2,0,1])),m.match(m.mix([3,2,0,1]),m.mix([0,0,5,0])),m.match(m.mix([3,2,0,1]),m.mix([3,2.5,0,1])),m.match(m.mix([6,4,0,2]),m.mix([3,2,0,1]))])"); check('הברמן: זהה 100, רחוק נמוך, כמות לא משנה', r[0] == 100 and r[1] < 40 and 80 < r[2] < 100 and r[3] == 100, r)
    start(g, 'barman', 'לבר 🍹')
    for k in range(3):
        g.wait_for_timeout(300); shot(g, f'barman-{k}'); ready(g)
        for q in range(2):
            if q: ready(g)
            if k == 0 and q == 0:
                x, y, w, hh = raw(g, '.bar-bottle'); touch(g, 'touchStart', [(0, x + w / 2, y + hh / 2)]); g.wait_for_timeout(900); touch(g, 'touchEnd', []); g.wait_for_timeout(100); check('הברמן: החזקה מוזגת', g.evaluate("parseInt(document.querySelector('.bar-glass i').style.height)") > 10); shot(g, 'barman-pour'); overflow(g, 'הברמן')
            g.evaluate("x=>__shaketDebug.ctx.dbg.set(x?[...__shaketDebug.ctx.dbg.goal]:[1,1,8,0])", q == 0); tap(g, 'זה הצבע ✋'); g.wait_for_timeout(200)
        shot(g, 'barman-res') if k == 0 else None; check('הברמן: מזיגה מדויקת 100%', '100%' in g.locator('.groot').inner_text()); tap(g, 'ממשיכים'); drank(g)
    finished(g, 'הברמן')
def tictac(g):
    r = g.evaluate("import('./js/games/tictac.js').then(m=>[m.place([0,1,5],8),m.lineOf([1,5,8]),m.lineOf([8,0,4]),m.lineOf([0,1])])"); check('איקס עיגול: הרביעי מוחק את הישן', r[0] == [1, 5, 8] and r[1] is None and r[2] and r[3] is None, r)
    start(g, 'tictac', 'מתחילים ❌⭕')
    for k in range(2):
        g.wait_for_timeout(300); me = D(g, '.turn'); seq = [0, 1, 4, 2, 3, 6, 5] if k == 0 else None
        c = lambda i: (g.locator('.tt-cell').nth(i).tap(), g.wait_for_timeout(80))
        if k == 0:
            # X:0,4,3 (אין שלשה) O:1,2,6; X שם 5 => 0 נמחק ונשארים 4,3,5 = שלשה
            for i in seq[:6]: c(i)
            check('איקס עיגול: הישן מהבהב', g.locator('.tt-cell.old').count() == 1); shot(g, 'tictac-1'); overflow(g, 'איקס עיגול'); c(5); g.wait_for_timeout(300); shot(g, 'tictac-2'); t = drank(g)
            check('איקס עיגול: המשבצת הישנה התפנתה והשלשה נספרה', 'שלשה' in t)
        else:
            w2 = 1 - me
            for i in [0, 3, 1, 4, 8, 5]: c(i)
            t = drank(g)
    n = 0
    while not g.locator('.end3d').count() and n < 3:
        n += 1; g.wait_for_timeout(500)
        if g.locator('.overlay:not(.closing)').count(): drank(g); g.wait_for_timeout(800); continue
        if g.locator('.tt-cell').count():
            for i in [0, 3, 1, 4, 2]: g.locator('.tt-cell').nth(i).tap(); g.wait_for_timeout(80)
            drank(g)
    g.wait_for_selector('.end3d', timeout=15000); check('איקס עיגול: מגיע לסוף ולמסך הסיום', True)
def snakes(g):
    start(g, 'snakes', 'לשחרר את הנחשים')
    for k in range(2):
        g.wait_for_function("__shaketDebug.ctx.dbg.st==='run'", timeout=15000); s = raw(g, '.snk-pad.h0'); x, y = s[0] + s[2] / 2, s[1] + s[3] / 2; s1 = raw(g, '.snk-pad.h1'); x1, y1 = s1[0] + s1[2] / 2, s1[1] + s1[3] / 2
        # שחקן 1 מסתובב במעגלים גדולים בעדינות, שחקן 0 נכנס בקיר ימין
        touch(g, 'touchStart', [(0, x, y)]); touch(g, 'touchStart', [(0, x, y), (1, x1, y1)]); touch(g, 'touchMove', [(0, x - 40, y), (1, x1, y1 + 20)]); g.wait_for_timeout(500); check('נחשים: הגרירה מסובבת', abs(abs(D(g, '.sn[0].a')) - 3.14) < .35, D(g, '.sn[0].a')) if k == 0 else None
        if k == 0: shot(g, 'snakes-1')
        g.wait_for_function("__shaketDebug.ctx.dbg.st==='done'", timeout=20000); check('נחשים: רק מי שנכנס בקיר נפסל', D(g, '.sn[0].dead') and not D(g, '.sn[1].dead')) if k == 0 else None; touch(g, 'touchEnd', []); drank(g)
    finished(g, 'נחשים')
def sumo(g):
    r = g.evaluate("""import('./js/games/sumo.js').then(m=>{const hit=(p,c1)=>{const w=[{y:.2,v:-m.power(p),c:0,rest:1},{y:-.2,v:0,c:c1,rest:1}];for(let i=0;i<600;i++)m.stepSumo(w,1/240);return -w[1].y-.2};return [hit(.9,0),hit(.9,.5),hit(.1,0),m.power(2)]})"""); check('סומו: מלאה חזקה מקצרה, וטוען נהדף יותר', r[1] > r[0] > r[2] > 0 and r[3] == 0, [round(v, 2) for v in r])
    start(g, 'sumo', 'לזירה 🤼')
    for k in range(2):
        g.wait_for_function("__shaketDebug.ctx.dbg.st==='run'", timeout=15000); s = raw(g, '.sumo-pad.h0'); x, y = s[0] + s[2] / 2, s[1] + s[3] / 2
        for n in range(14):
            touch(g, 'touchStart', [(0, x, y)]); g.wait_for_timeout(950); touch(g, 'touchEnd', [])
            if k == 0 and n == 1: shot(g, 'sumo-1')
            g.wait_for_timeout(350)
            if D(g, '.st') == 'done': break
        check(f'סומו: מכות מלאות הודפות החוצה ({n + 1} מכות)', D(g, '.st') == 'done' and n > 0); t = drank(g)
    finished(g, 'סומו')
def lastline(g):
    r = g.evaluate("Promise.all([import('./js/core/drop.js'),import('./js/data/lastline.js')]).then(([d,l])=>[l.default.length,l.default.every(x=>d.simulate(x,x.s)==='in'&&d.simulate(x,[])!=='in'&&d.inkOf(x.s)<=x.ink)])"); check('קו אחרון: כל השלבים פתירים, ולא בלי קו', r == [48, True], r)
    start(g, 'lastline', 'לתת לי את העט')
    for k in range(6):
        ready(g); g.wait_for_timeout(250); good = k % 2 == 0
        for n in range(1 if good else 3):
            pts = D(g, '.L.s') if good else [[3, 95], [12, 95]]; a, b = [g.evaluate("p=>__shaketDebug.ctx.dbg.xy(p)", p) for p in pts]; touch(g, 'touchStart', [(0, *a)])
            for i in range(1, 9): touch(g, 'touchMove', [(0, a[0] + (b[0] - a[0]) * i / 8, a[1] + (b[1] - a[1]) * i / 8)])
            touch(g, 'touchEnd', []); g.wait_for_timeout(80)
            if k == 4: shot(g, 'lastline-1'); overflow(g, 'קו אחרון')
            g.get_by_text('לשחרר את הטיפה').tap(); g.wait_for_function("['draw','done'].includes(__shaketDebug.ctx.dbg.st)", timeout=20000)
        g.wait_for_timeout(500); shot(g, 'lastline-2') if k == 5 else None; t = drank(g); check(f"קו אחרון: שלב {k + 1} {'נפתר עם הפתרון' if good else 'נכשל בקו גרוע'}", ('הכני' in t) == good, t[:60].replace('\n', ' '))
    finished(g, 'קו אחרון')
def heist(g):
    r = g.evaluate("import('./js/games/heist.js').then(m=>[m.split(5,true,false,false),m.split(5,true,true,false),m.split(5,false,false,false),m.split(5,false,false,true)])"); check('השוד: חוקי החלוקה', [x['drink'] for x in r] == [[0, 5], [3, 3], [0, 0], [3, 3]] and r[2]['pot'] == 7, r)
    start(g, 'heist', 'לכספת 💰')
    for k, (a, b) in enumerate([(0, 0), (0, 1), (1, 1), (0, 0), (0, 0)]):
        shot(g, 'heist-1') if k == 1 else None; tap(g, 'בוחרים בסתר'); pot = D(g, '.pot')
        for v in (a, b): ready(g); shot(g, 'heist-2') if k == 0 else None; overflow(g, 'השוד') if k == 0 else None; g.locator('.heist-opt.steal' if v else '.heist-opt.share').tap(); g.wait_for_timeout(100)
        if k == 1: g.wait_for_timeout(2300); shot(g, 'heist-3')
        if a or b or k == 4: t = drank(g); check(f'השוד: סיבוב {k + 1} מספר השלוקים מדויק', str(pot if a != b else -(-pot // 2)) in t, (pot, t[:90].replace('\n', ' ')))
        else: g.wait_for_timeout(3400)
    finished(g, 'השוד')
def telepathy(g):
    start(g, 'telepathy', 'להתחבר 🧠')
    for k in range(6):
        ready(g); o = D(g, '.q.o'); shot(g, 'telepathy-1') if k == 0 else None; overflow(g, 'טלפתיה') if k == 0 else None; g.locator('.knowme-opt').filter(has=g.locator('xpath=.')).evaluate_all("(e,v)=>e.find(b=>b.dataset.o===v).click()", o[0]); ready(g); g.evaluate("v=>[...document.querySelectorAll('.knowme-opt')].find(b=>b.dataset.o===v).click()", o[1] if k == 1 else o[0])
        g.wait_for_timeout(1100); shot(g, 'telepathy-2') if k == 0 else None
        if k == 1: t = drank(g); check('טלפתיה: לא התאים = שניכם', t.count('לא קלטתם') == 2)
        else: tap(g, 'הלאה')
    finished(g, 'טלפתיה')
def touchwhat(g):
    start(g, 'touchwhat', 'לעצום עיניים')
    for k in range(6):
        ready(g)
        if k == 0: shot(g, 'touch-1'); a = D(g, '.it.t'); g.locator('.btn.ghost').last.tap(); g.wait_for_timeout(100); check('מה נגע בך: אפשר להחליף', D(g, '.it.t') != a)
        it = D(g, '.it.t'); tap(g, 'נגעתי, אפשר'); g.wait_for_timeout(150); check('מה נגע בך: 6 אפשרויות עם התשובה', g.locator('.tw-opt').count() == 6 and g.locator('.tw-opt').evaluate_all("(e,v)=>e.filter(b=>b.dataset.o===v).length", it) == 1) if k == 0 else None
        if k == 0: shot(g, 'touch-2'); overflow(g, 'מה נגע בך')
        g.evaluate("([v,ok])=>[...document.querySelectorAll('.tw-opt')].find(b=>(b.dataset.o===v)===ok).click()", [it, k % 3 != 0]); drank(g)
    finished(g, 'מה נגע בך')
def pulse(g):
    start(g, 'pulse', 'לתת יד 💓')
    for k in range(4):
        ready(g)
        for q in range(2):
            tap(g, 'מתחילים לספור'); shot(g, 'pulse-1') if k == 0 and q == 0 else None; g.wait_for_selector('.pulse-val', timeout=25000)
            if q and k != 1: g.locator('.pulse-step').first.tap(); g.locator('.pulse-step').first.tap()
            shot(g, 'pulse-2') if k == 0 and q else None; overflow(g, 'דופק') if k == 0 and q else None; tap(g, 'זה המספר ✋'); g.wait_for_timeout(150)
            if not q: s = g.locator('.lips-say').inner_text(); check('דופק: משפט נקי', '[' not in s, s); shot(g, 'pulse-w') if k == 0 else None; tap(g, 'לחשתי, סופרים')
        shot(g, 'pulse-3') if k == 0 else None; tap(g, 'ממשיכים'); t = drank(g); check('דופק: עלה = המתרגש, לא עלה = הלוחש', ('הסגיר' in t) if k != 1 else ('לא עבדה' in t)) if k < 2 else None
    finished(g, 'דופק')
def mission(g):
    M = "JSON.parse(localStorage.getItem('%s')).mission" % KEY
    def go():
        start(g, 'mission', 'לקבל משימה')
        for q in range(2): ready(g); shot(g, 'mission-1') if q == 0 else None; overflow(g, 'משימה') if q == 0 else None; t = g.locator('.mis-opt').first.inner_text(); check('משימה: טקסט נקי', '[' not in t and '{' not in t, t); g.locator('.mis-opt').first.tap(); g.wait_for_timeout(100)
        shot(g, 'mission-2'); tap(g, 'ממשיכים כרגיל'); done_end()
    end = lambda: (g.evaluate("__shaketDebug.startGame('reflex')"), g.wait_for_timeout(200), g.evaluate("void __shaketDebug.ctx.finish({title:'x',winner:null,entries:[]})"), done_end())
    def done_end():
        for _ in range(3):  # אולי גם הפתעת בר אחרי מסך השתייה
            drank(g); g.wait_for_timeout(700)
            if g.locator('.end3d').count() and not g.locator('.overlay:not(.closing)').count(): return
    go(); check('משימה: נספרים 3 משחקים, והמשימה עצמה לא', g.evaluate(M + '.left') == 3); end(); check('משימה: יורד אחרי משחק', g.evaluate(M + '.left') == 2); g.evaluate("__shaketDebug.go('home')"); g.wait_for_timeout(300); shot(g, 'mission-home')
    g.locator('.spy-chip').tap(); g.wait_for_timeout(350); shot(g, 'mission-3'); own = g.evaluate(M + '.m.map(x=>x.t)'); txt = g.locator('.overlay').last.inner_text(); check('משימה: החלון לא חושף משימות', not any(o in txt for o in own)); g.get_by_text('הצלחתי ✅').first.tap(); g.wait_for_timeout(100); shot(g, 'mission-4'); tap(g, 'כן, נפלתי בפח'); g.wait_for_timeout(300); t = drank(g); check('משימה: הצלחה = השני שותה', 'נפלת בפח' in t)
    check('משימה: השנייה ממשיכה', g.evaluate(M + '.m.map(x=>x.st).join()') == 'win,on'); g.wait_for_timeout(300); end(); end(); g.evaluate("__shaketDebug.go('home')"); g.wait_for_timeout(500); shot(g, 'mission-5'); tap(g, 'לא קרה'); g.wait_for_timeout(300); t = drank(g); check('משימה: נגמר הזמן = שותים ונסגר', 'המשימה לא בוצעה' in t and g.evaluate(M) is None and g.locator('.spy-chip').count() == 0)
    go(); g.evaluate("__shaketDebug.go('home')"); g.wait_for_timeout(200); g.locator('.spy-chip').tap(); g.wait_for_timeout(300); g.get_by_text('תפסו אותו').tap(); tap(g, 'ניחוש נכון'); g.wait_for_timeout(300); check('משימה: נתפס = הוא שותה', 'נתפסת על חם' in drank(g)); check('משימה: מגיעה לסוף', True)

ALL = dict(brim=brim, poison=poison, horses=horses, roulette=roulette, mines=mines, wire=wire, hotcold=hotcold, scale=scale, backdraw=backdraw, auction=auction, catmouse=catmouse, blindmaze=blindmaze, fishing=fishing, tray=tray, penalty=penalty, halves=halves, highlow=highlow, hockey=hockey, tug=tug, bottle=bottle,
    lips=lips, barman=barman, tictac=tictac, snakes=snakes, sumo=sumo, lastline=lastline, heist=heist, telepathy=telepathy, touchwhat=touchwhat, pulse=pulse, mission=mission)
with sync_playwright() as pw:
    for n in av or ALL:
        b, g = boot(pw, GL if n == 'hotcold' else NOGL)
        try: ALL[n](g)
        except Exception as e: check(f'{n}: רץ עד הסוף', False, str(e)[:300]); shot(g, n + '-ERR')
        check(f'{n}: בלי שגיאות', not g.errs, g.errs or ''); b.close()
    if not av:
        b, g = boot(pw, NOGL)
        try: hotcold(g, '-flat')
        except Exception as e: check('hotcold-flat', False, str(e)[:300]); shot(g, 'flat-ERR')
        check('hotcold-flat: בלי שגיאות', not g.errs, g.errs or ''); b.close()
print('\nנכשלו:', fails or 'אין'); sys.exit(1 if fails else 0)
