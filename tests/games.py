"""משחק כל אחד משמונת המשחקים החדשים מההתחלה עד הסוף, במגע אמיתי (CDP), ובודק את החוקים.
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
def liar(g):
    start(g, 'liar', 'מגלגלים 🎲')
    for r in range(3):
        ready(g); 
        if r == 0: shot(g, 'liar-1'); overflow(g, 'קוביות שקרן')
        check('שקרן: אין "שקרן" בתור הפותח', g.get_by_text('🤥 שקרן! פותחים').count() == 0); g.locator('.groot > .btn.primary').tap(); ready(g); shot(g, 'liar-2'); tap(g, '🤥 שקרן! פותחים'); g.wait_for_timeout(200); shot(g, 'liar-3'); tap(g, 'שותים 🥃'); drank(g)
        if g.locator('.end3d').count() or g.locator('.overlay').count(): break
    finished(g, 'קוביות שקרן')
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
        target = {'x': .1, 'y': 1.72, 'z': .08} if run == 0 else {'x': .1, 'y': .6, 'z': .05}
        g.touchscreen.tap(*at(target)); g.wait_for_timeout(200); check(f'חם־קר{tag}: סימון נקודה', g.locator('.hc-dot').count() == 1); tap(g, 'זה המקום'); ready(g); g.wait_for_timeout(900)
        if run == 0:
            g.touchscreen.tap(*at(knee)); g.wait_for_timeout(250); far = g.locator('.hc-meter b').inner_text(); shot(g, 'hotcold-2' + tag); check(f'חם־קר{tag}: רחוק = קר', any(w in far for w in ('קר', 'קפוא')), far); g.touchscreen.tap(*at(target)); g.wait_for_timeout(250); check(f'חם־קר{tag}: מצא', 'בדיוק' in g.locator('.hc-meter b').inner_text()); g.wait_for_timeout(900); d = g.evaluate("()=>{const r=[...document.querySelectorAll('.hc-dot')].pop().getBoundingClientRect();return [r.x+13,r.y+13]}"); q = at(target); check(f'חם־קר{tag}: הנקודה נשארת על הגוף', abs(d[0]-q[0]) < 5 and abs(d[1]-q[1]) < 5, [d, q]); shot(g, 'hotcold-3' + tag); g.locator('.groot .btn.primary').tap(); t = drank(g)
        else:
            for _ in range(6): g.touchscreen.tap(*at({'x': 0, 'y': 1.75, 'z': .1})); g.wait_for_timeout(120)
            check(f'חם־קר{tag}: שישה ניסיונות ונגמר', 'לא מצאת' in g.locator('.hc-meter b').inner_text()); g.locator('.groot .btn.primary').tap(); drank(g)
    finished(g, 'חם־קר' + tag)

if SMALL: VP = (360, 640)
ALL = dict(brim=brim, poison=poison, liar=liar, horses=horses, roulette=roulette, mines=mines, wire=wire, hotcold=hotcold)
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
