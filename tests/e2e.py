"""בדיקות מקצה לקצה בלחיצות אמיתיות על מסך בגודל טלפון.
הרצה:  pip install playwright && python3 tests/e2e.py [--shots DIR]
משתנה CHROME = נתיב לכרום (ברירת מחדל /usr/bin/google-chrome)."""
import functools, http.server, json, os, socketserver, sys, threading, time
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = sys.argv[sys.argv.index('--shots') + 1] if '--shots' in sys.argv else None
KEY = 'shaket-bamirpeset-v1'
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-background-networking']

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT)); srv.daemon_threads = True
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/index.html'
fails = []
def check(name, ok, info=''):
    print(('✓' if ok else '✗ FAIL'), name, info)
    if not ok: fails.append(name)

BASE = {'setupDone': True, 'mode': 'journey', 'players': [{'name': '', 'g': 'm'}, {'name': '', 'g': 'f'}]}
def page(pw, st, vp=(412, 780), args=ARGS):
    b = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=args)
    c = b.new_context(viewport={'width': vp[0], 'height': vp[1]}, has_touch=True, is_mobile=True, service_workers='block')
    if st is not None: c.add_init_script(f"if(!localStorage.getItem('{KEY}'))localStorage.setItem('{KEY}',JSON.stringify({json.dumps(st)}))")
    g = c.new_page(); g.errs = []
    g.on('pageerror', lambda e: g.errs.append('page: ' + str(e)))
    g.on('console', lambda m: g.errs.append(m.text[:200]) if m.type == 'error' and 'vibrate' not in m.text and 'favicon' not in m.text else None)
    g.goto(URL); g.wait_for_function("window.__shaketDebug && __shaketDebug.d3.status !== 'loading'", timeout=60000)
    return b, g
def shot(g, n):
    if SHOTS: g.screenshot(path=os.path.join(SHOTS, n + '.png'))

# כל כפתור שנראה על המסך חייב להיות זה שמקבל את הנגיעה, ולא להיחתך בצדדים
AUDIT = """()=>{const top=[...document.querySelectorAll('.overlay:not(.closing)')].pop()||document.querySelector('.bed-screen')||document;const bad=[];let n=0;
for(const b of top.querySelectorAll('button')){const r=b.getBoundingClientRect();if(r.width<2||r.height<2)continue;const x=r.x+r.width/2,y=r.y+r.height/2;
if(y<0||y>innerHeight||b.disabled)continue;const sc=b.closest('.ed-strip,.cat-row,.chips');if((x<0||x>innerWidth||r.x<-1||r.right>innerWidth+1)){if(!sc)bad.push('off-screen: '+b.textContent.slice(0,24));continue}
const m=b.closest('main,.bed-root,.overlay-card,.ed-rows');if(m){const q=m.getBoundingClientRect();if(y<q.y||y>q.bottom)continue}n++;const e=document.elementFromPoint(x,y);if(!(e&&(b.contains(e)||e.contains(b)&&e.closest('button'))))bad.push(b.textContent.slice(0,24)+' <- '+(e?e.className||e.tagName:'none'))}return {n,bad}}"""
def audit(g, name):
    r = g.evaluate(AUDIT); check(f'כפתורים לחיצים: {name}', r['n'] > 0 and not r['bad'], f"{r['n']} {r['bad'] or ''}")

with sync_playwright() as pw:
    # מסך פתיחה
    b, g = page(pw, None); g.wait_for_timeout(500); audit(g, 'פתיחה'); shot(g, 'setup')
    g.get_by_text('יאללה למזוג').scroll_into_view_if_needed(); g.get_by_text('יאללה למזוג').tap(); g.wait_for_timeout(500)
    check('נכנסים למסך הבית', g.evaluate('__shaketDebug.view') == 'home'); check('בלי שגיאות (פתיחה)', not g.errs, g.errs or ''); b.close()

    b, g = page(pw, BASE); g.wait_for_timeout(800)
    check('תלת־ממד נטען', g.evaluate('__shaketDebug.d3.status') == 'ready')
    audit(g, 'מסע'); shot(g, 'journey')
    g.context.new_cdp_session(g).send('Emulation.setCPUThrottlingRate', {'rate': 6})
    ms = g.evaluate("()=>{const t=performance.now();__shaketDebug.go('home');return performance.now()-t}")
    check('ציור הבית מהיר במעבד איטי פי 6', ms < 120, f'{ms:.0f}ms')
    g.context.new_cdp_session(g).send('Emulation.setCPUThrottlingRate', {'rate': 1})
    g.locator('.drunk-btn').nth(0).tap(); g.wait_for_timeout(200)
    check('כפתור שיכור מסמן', g.evaluate(f"JSON.parse(localStorage.getItem('{KEY}')).players[0].drunk") == 1)
    # נגיעה בתג המשחק בתוך העולם מתחילה משחק
    pt = g.evaluate("()=>{const W=__shaketDebug.d3.W;const r=W.canvas.getBoundingClientRect();const p=W.project(W.badges[W.pos].position);return [r.x+p.x,r.y+p.y]}")
    g.touchscreen.tap(*pt); g.wait_for_timeout(500); check('נגיעה בתג המשחק מפעילה אותו', g.evaluate('__shaketDebug.view') == 'game')
    g.evaluate("__shaketDebug.go('home')"); g.wait_for_timeout(400)
    g.locator('.pc-edit').nth(1).tap(); g.wait_for_timeout(900); audit(g, 'עורך דמות'); shot(g, 'editor')
    check('ברירת המחדל: דמות מצולמת', g.evaluate("__shaketDebug.d3.W.players.every(p=>p.photo&&p.pose=='idle')"))
    g.get_by_text('תלת־ממד לעיצוב').tap(); g.wait_for_function("!__shaketDebug.d3.W.players[1].photo&&__shaketDebug.d3.W.players[1].body.visible", timeout=30000); check('מעבר לתלת־ממד: הדמות על הבמה', g.evaluate("__shaketDebug.d3.W.players[1].root.parent===__shaketDebug.d3.W.solo")); audit(g, 'עורך תלת־ממד')
    g.get_by_role('button', name='קוקו', exact=True).tap(); g.get_by_text('סיימתי').tap(); g.wait_for_timeout(500)
    check('העיצוב נשמר', g.evaluate(f"JSON.parse(localStorage.getItem('{KEY}')).players[1].av.hs") == 'ponytail01'); check('העיצוב הוחלף על הדמות', g.evaluate("__shaketDebug.d3.W.players[1].av.hs") == 'ponytail01')
    g.get_by_role('button', name='משחק חופשי').tap(); g.wait_for_timeout(600); audit(g, 'משחק חופשי'); shot(g, 'free')
    for v in ('vault', 'settings'):
        g.evaluate(f"__shaketDebug.go('{v}')"); g.wait_for_timeout(300); audit(g, v)

    # כל המשחקים נפתחים, הכפתורים לחיצים ואפשר לצאת
    ids = g.evaluate("import('./js/games/index.js').then(m=>m.GAMES.map(x=>x.id))")
    for i in ids:
        e0 = len(g.errs); g.evaluate("__shaketDebug.go('home')"); g.evaluate(f"__shaketDebug.startGame('{i}')"); g.wait_for_timeout(250)
        r = g.evaluate(AUDIT); btns = g.locator('.groot button.primary:visible'); 
        if btns.count():
            try: btns.first.tap(timeout=2500)
            except Exception as ex: r['bad'].append('tap: ' + str(ex)[:60])
        g.wait_for_timeout(350); r2 = g.evaluate(AUDIT); x = g.locator('.ghead .iconbtn:visible, .fab-exit:visible'); x.first.tap(); g.wait_for_timeout(120)
        ok = not r['bad'] and not r2['bad'] and len(g.errs) == e0 and g.evaluate('__shaketDebug.view') == 'home'
        check(f'משחק {i}', ok, '' if ok else f"{r['bad']} {r2['bad']} {g.errs[e0:]}")
    check('בלי שגיאות (כללי)', not g.errs, g.errs or ''); b.close()

    # סיום משחק אמיתי: שותים, מנצח, כימיה, הליכה לצומת הבא
    b, g = page(pw, {**BASE, 'chem': 95}); g.locator('.hud-play .primary').tap(); g.wait_for_timeout(300)
    g.evaluate("void __shaketDebug.ctx.finish({title:'בדיקה',winner:0,entries:[{p:1,sips:2,reason:'הפסד'}]})"); g.wait_for_timeout(500); audit(g, 'מסך שתו')
    g.get_by_text('שתינו! המשך').tap(); g.wait_for_timeout(1500); audit(g, 'סוף סיבוב'); shot(g, 'end')
    st = lambda k: g.evaluate(f"JSON.parse(localStorage.getItem('{KEY}')).{k}")
    check('כימיה עולה לאט (100 לאורך כל המסע)', 96 < st('chem') < 99.5, st('chem')); check('המנצח מגיב בשמחה והמפסיד עצוב', g.evaluate("__shaketDebug.d3.W.players.map(p=>p.mode).join()") == 'cheer,sad')
    g.get_by_text('חזרה למפה').tap(); g.wait_for_timeout(1600); shot(g, 'walk'); check('הזוג הולך', g.evaluate("!!__shaketDebug.d3.W.walk")); audit(g, 'בזמן הליכה')
    g.wait_for_function("!__shaketDebug.d3.W.walk", timeout=40000); check('הגיעו לצומת 1', g.evaluate("__shaketDebug.d3.W.u") == 1)
    # משחק נוסף ממלא את המד, והדלת נפתחת לבד
    g.locator('.hud-play .primary').tap(); g.wait_for_timeout(300); g.evaluate("void __shaketDebug.ctx.finish({title:'בדיקה',winner:null,entries:[]})"); g.wait_for_timeout(500)
    g.get_by_text('שתינו! המשך').tap(); g.wait_for_timeout(700); g.get_by_text('חזרה למפה').tap()
    g.wait_for_selector('.door3d', timeout=15000); check('הדלת נפתחת לבד ב־100%', st('chem') == 100); g.wait_for_timeout(1500); shot(g, 'door')
    g.wait_for_selector('.door3d', state='detached', timeout=15000); g.wait_for_timeout(300); audit(g, 'חדר שינה'); shot(g, 'bedroom')
    g.get_by_text('חוזרים למרפסת').tap(); g.wait_for_timeout(500); audit(g, 'חזרה מהחדר'); check('חזרנו לבית', g.evaluate('__shaketDebug.view') == 'home')
    g.get_by_role('button', name='הולכים למיטה').tap(); g.wait_for_timeout(700); t0 = g.evaluate('__shaketDebug.d3.W.cine.t'); g.locator('.door3d').tap(); g.wait_for_selector('.door3d', state='detached', timeout=8000); t1 = g.evaluate('__shaketDebug.d3.W.cine.t'); check('נגיעה מדלגת על הדלת', t1 < 3.4, f'{t0:.1f}->{t1:.1f}'); audit(g, 'חדר שינה אחרי דילוג'); check('הנגיעה לא עברה לכפתור שמתחת', g.get_by_text('עושים הסכם מיטה').count() == 1)
    check('בלי שגיאות (מסע)', not g.errs, g.errs or ''); b.close()

    # התמונות של השחקנים: נטענות מקובץ, נשמרות בטלפון, קובץ שגוי לא פוגע, ואפשר למחוק
    import base64, tempfile
    b, g = page(pw, BASE); sent = []; g.on('request', lambda r: sent.append(r.method) if r.method != 'GET' else None); png = lambda s: 'data:image/webp;base64,' + base64.b64encode(open(os.path.join(ROOT, f'models/ph/{s}_idle.webp'), 'rb').read()).decode()
    pk = {'kind': 'shaket-photos', 'v': 1, 'people': {s: {'tall': 1.7, 'marks': {'Neck': [0, 1.4]}, 'poses': {p: {'w': .5, 'h': 1.71, 'ax': .5, 'img': png(s)} for p in ('idle', 'back')}} for s in 'mf'}}
    tmp = tempfile.mkdtemp(); good, wrong = os.path.join(tmp, 'a.photos.json'), os.path.join(tmp, 'b.json'); json.dump(pk, open(good, 'w')); open(wrong, 'w').write('{"x":1}')
    own = lambda: g.evaluate("__shaketDebug.d3.W.players.map(p=>p.set0&&p.set0.tall)"); g.locator('.pc-edit').first.tap(); g.get_by_text('טעינת התמונות שלנו').wait_for(); audit(g, 'עורך תמונות')
    g.locator('input[type=file]').set_input_files(wrong); g.wait_for_timeout(500); check('קובץ שגוי: הודעה, והדמויות נשארות', 'לא קובץ' in g.locator('.toast').inner_text() and own() == [1.8, 1.72], own())
    g.locator('input[type=file]').set_input_files(good); g.get_by_text('החלפת התמונות שלנו').wait_for(); g.wait_for_timeout(600); check('התמונות שלנו על שתי הדמויות', own() == [1.7, 1.7], own()); shot(g, 'ours'); audit(g, 'עורך עם התמונות שלנו')
    g.reload(); g.wait_for_function("window.__shaketDebug && __shaketDebug.d3.status == 'ready'", timeout=60000); g.wait_for_timeout(600); check('התמונות נשמרות אחרי סגירה', own() == [1.7, 1.7], own())
    g.evaluate("__shaketDebug.d3.W.players.forEach(p=>{p.set('walk');p.update(.02)})"); check('הליכה עם תמונת הגב', g.evaluate("__shaketDebug.d3.W.players.every(p=>p.pose=='back')"))
    # לבושים וצבעים: בוחרים, צובעים, נשמר, וקובץ בלי צביעה לא מציג צבעים
    red = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/iZk9HQAAAABJRU5ErkJggg=='; pose = lambda s: {'w': .5, 'h': 1.71, 'ax': .5, 'img': png(s), 'mask': red, 'ref': [.05, .01]}
    pk2 = {'kind': 'shaket-photos', 'v': 2, 'people': {'f': {'tall': 1.66, 'outfits': [{'id': 'a', 'name': 'שמלה', 'dye': True, 'poses': {'idle': pose('f')}}, {'id': 'b', 'name': 'ז׳קט', 'poses': {'idle': pose('m')}}]}}}; json.dump(pk2, open(good, 'w'))
    P1 = lambda k: g.evaluate(f"(()=>{{const p=__shaketDebug.d3.W.players[1];return {k}}})()")
    g.locator('.pc-edit').nth(1).tap(); g.locator('input[type=file]').set_input_files(good); g.locator('.ed-fit').first.wait_for(); g.wait_for_timeout(500); check('לבושים: שניים בעורך', g.locator('.ed-fit').count() == 2 and P1('p.wear.id') == 'a'); audit(g, 'עורך לבושים')
    g.get_by_role('button', name='צבע הבגד 6', exact=True).tap(); g.wait_for_timeout(500); check('צבע הבגד עובד', P1('p.u.dye.value.x') == 1); g.get_by_role('button', name='צבע שיער 13', exact=True).tap(); g.wait_for_timeout(400); check('צבע שיער עובד', P1('p.u.dye.value.y') == 1)
    g.get_by_role('button', name='ז׳קט', exact=True).tap(); g.wait_for_timeout(700); check('החלפת לבוש', P1('p.wear.id') == 'b' and P1('p.u.dye.value.x') == 0 and g.get_by_role('button', name='צבע הבגד 6', exact=True).count() == 0)
    g.get_by_text('סיימתי').tap(); g.reload(); g.wait_for_function("window.__shaketDebug && __shaketDebug.d3.status == 'ready'", timeout=60000); g.wait_for_timeout(600); check('הלבוש נשמר', P1('p.wear.id') == 'b' and P1('p.u.dye.value.y') == 1)
    g.locator('.pc-edit').first.tap(); g.get_by_text('חזרה לדמויות של המשחק').tap(); g.get_by_text('כן, למחוק').tap(); g.get_by_text('טעינת התמונות שלנו').wait_for(); g.wait_for_timeout(600); check('מחיקה מחזירה את הדמויות של המשחק', own() == [1.8, 1.72], own())
    check('שום תמונה לא נשלחת החוצה', not sent, sent); check('בלי שגיאות (תמונות)', not [e for e in g.errs if 'ours' not in e], g.errs or ''); b.close()

    # כפתור חזור של הטלפון וכפתור דלג
    b, g = page(pw, BASE); view = lambda: g.evaluate('__shaketDebug.view'); gid = lambda: g.evaluate('__shaketDebug.ctx && __shaketDebug.ctx.id')
    back = lambda: (g.evaluate('history.back()'), g.wait_for_timeout(450))
    start = lambda: (g.locator('.hud-play .primary').tap(), g.wait_for_timeout(300))
    start(); seen = [gid()]
    for _ in range(4): g.locator('.skipbtn:visible').first.tap(); g.wait_for_timeout(250); seen.append(gid())
    check('דלג עובר כל פעם למשחק אחר', len(set(seen)) == 5, seen); pos = g.evaluate(f"JSON.parse(localStorage.getItem('{KEY}')).journey.rounds"); check('דלג לא מקדם ולא מעניש', pos == 0 and g.evaluate("__shaketDebug.state.stats[0].sips+__shaketDebug.state.stats[1].sips") == 0)
    audit(g, 'כותרת משחק'); shot(g, 'game'); back(); check('חזור בתחילת משחק: למפה', view() == 'home')
    g.evaluate("__shaketDebug.startGame('steady')"); g.touchscreen.tap(200, 640); g.wait_for_timeout(300); g.evaluate("(()=>{const d=Date.now;Date.now=()=>d()+60000})()"); back(); check('חזור באמצע משחק שואל קודם', g.locator('.overlay').count() == 1 and view() == 'game'); shot(g, 'ask')
    back(); check('חזור על השאלה: ממשיכים לשחק', view() == 'game' and g.locator('.overlay:not(.closing)').count() == 0)
    g.locator('.ghead .backbtn').tap(); g.wait_for_timeout(300); g.get_by_text('כן, יוצאים').tap(); g.wait_for_timeout(400); check('אישור יציאה: למפה', view() == 'home')
    g.locator('.pc-edit').first.tap(); g.wait_for_timeout(400); back(); check('חזור סוגר את עורך הדמות', g.locator('.overlay:not(.closing)').count() == 0 and view() == 'home')
    g.get_by_role('button', name='הגדרות').tap(); g.wait_for_timeout(250); audit(g, 'הגדרות עם חזור'); back(); check('חזור מההגדרות: הביתה', view() == 'home')
    g.get_by_role('button', name='הולכים למיטה').tap(); g.wait_for_timeout(500); g.locator('.door3d').tap(); g.wait_for_selector('.door3d', state='detached', timeout=8000)
    g.get_by_text('עושים הסכם מיטה').tap(); g.wait_for_timeout(200); g.locator('.pass .btn.primary').tap(); g.wait_for_timeout(200); g.get_by_text('✅ כן').tap(); g.wait_for_timeout(200)
    check('הסכם: שאלה 2', g.locator('.bed-screen').get_by_text('2 מתוך').count() == 1); back(); check('חזור בהסכם: השאלה הקודמת', g.locator('.bed-screen').get_by_text('1 מתוך').count() == 1)
    back(); g.get_by_text('כן, לצאת').tap(); g.wait_for_timeout(400); g.get_by_text('מתחילים את הלילה').tap(); g.wait_for_timeout(300); back(); check('חזור על השאלה לא מתחיל בלי הסכם', g.get_by_text('נכנסים פנימה').count() >= 1 and g.locator('.bed-text').count() == 0)
    back(); check('חזור יוצא מהחדר הביתה', g.locator('.bed-screen').count() == 0 and view() == 'home')
    back(); check('חזור במסך הבית: אזהרה, לא יציאה', 'לצאת מהאפליקציה' in g.locator('.toast').inner_text() and view() == 'home'); g.wait_for_timeout(300); check('הלחיצה הבאה תצא', not g.evaluate('history.state && history.state.g'))
    g.evaluate("__shaketDebug.state.mode='free';__shaketDebug.go('home')"); s2 = []
    g.evaluate("__shaketDebug.startGame('trivia')")
    for _ in range(6): s2.append(gid()); g.evaluate("[...document.querySelectorAll('.skipbtn')].find(b=>b.offsetWidth).click()"); g.wait_for_timeout(120)
    check('דלג במשחק חופשי בלי חזרות', len(set(s2)) == 6, s2); check('בלי שגיאות (חזור ודלג)', not g.errs, g.errs or ''); b.close()

    # שדרוג מגרסה ישנה: משחק שנמחק שמור כמשחק הבא וכמועדף
    b, g = page(pw, {**BASE, 'favs': ['vote', 'clock'], 'journey': {'stage': 0, 'rounds': 1, 'finished': False, 'lastGame': 'story', 'next': {'pos': 1, 'id': 'vote'}}})
    g.wait_for_timeout(400); audit(g, 'מפה אחרי מחיקת משחקים'); g.locator('.hud-play .primary').tap(); g.wait_for_timeout(300); check('משחק שנמחק מוחלף', g.evaluate('__shaketDebug.view') == 'game'); check('ההתקדמות מהגרסה הישנה נשמרת', g.evaluate('__shaketDebug.state.journey.rounds') == 1); check('בלי שגיאות (שדרוג)', not g.errs, g.errs or '')
    # כל שלב במסע מפנה רק למשחקים קיימים
    bad = g.evaluate("Promise.all([import('./js/games/index.js'),import('./js/data/journey.js')]).then(([a,b])=>b.STAGES.flatMap(s=>s.games).filter(x=>!a.byId[x]))"); check('המסע מפנה רק למשחקים קיימים', not bad, bad or '')
    # בקבוק: כל הטקסטים מתמלאים (המשחק השלם נבדק ב־games.py)
    raw = g.evaluate("Promise.all([import('./js/data/bottle.js'),import('./js/core/bedroom.js')]).then(([d,b])=>d.default.flatMap(x=>[0,1].map(p=>b.voucherFill(x.t,p))))"); check('בקבוק: טקסטים מלאים', not [t for t in raw if any(c in t for c in '[]|{}')], len(raw))
    g.evaluate("__shaketDebug.go('home');__shaketDebug.startGame('bottle')"); g.get_by_text('מתחילים 🍾').tap(); g.wait_for_selector('.bw-disc'); audit(g, 'גלגל הבקבוק'); shot(g, 'bottle')
    g.evaluate("document.querySelectorAll('.overlay').forEach(o=>o.remove());__shaketDebug.ctx.busy=false"); b.close()
    b, g = page(pw, BASE); g.evaluate("__shaketDebug.startGame('drawing')"); g.get_by_text('🎨 מתחילים').tap(); g.wait_for_timeout(300); g.locator('.pass .btn.primary').tap(); g.wait_for_timeout(300); check('ציור: שתי מילים לבחירה', g.locator('.groot .primary.huge').count() == 2); shot(g, 'draw'); g.locator('.groot .primary.huge').first.tap(); g.wait_for_timeout(300); check('ציור מתחיל', g.locator('canvas:not(.c3d)').count() == 1); check('בלי שגיאות (ציור)', not g.errs, g.errs or ''); b.close()

    # דמויות: כל פריט בעורך קיים בקבצים, ברירת המחדל שמורה להתקנה בלי אינטרנט, ועיצוב מגרסה ישנה עובר
    b, g = page(pw, {**BASE, 'players': [{'name': '', 'g': 'm', 'av': {'photo': False, 'skin': 2, 'hs': 'beard', 'hc': 3, 'tp': 'suit', 'top': 7, 'lg': 'ripped', 'bot': 1, 'acc': 'crown'}}, {'name': '', 'g': 'f', 'av': {'photo': False, 'hs': 'witch', 'tp': 'witch', 'top': 2, 'lg': 'cargo', 'acc': 'party'}}]})
    av = g.evaluate("__shaketDebug.d3.W.players.map(p=>p.av)"); check('עיצוב ישן עובר לפריט דומה', av[0]['tp'] == 'male_elegantsuit01' and av[0]['fh'] == 'short' and av[0]['acc'] == 'crown' and av[0]['hc'] == 3 and av[1]['top'] == 2, av)
    files = g.evaluate('''async()=>{const {LOOKS,ACCS}=await import('./js/data/looks.js');const idx=await (await fetch('./models/p/index.json')).json();const skip=new Set(['none','bald','stubble','short','glasses','shades','crown','party','flower','devil','halo','cat']);const bad=[];
      for(const s of ['m','f'])for(const [k,o] of [...Object.entries(LOOKS[s]),['acc',ACCS[s]]])for(const [v] of o){if(!(await fetch(`./models/t/${s}_${k}_${v}.webp`)).ok)bad.push('thumb '+s+k+v);if(skip.has(v))continue;const it=idx[s].items[v];if(!it){bad.push(s+' '+v);continue}for(const f of [`${v}_${s}.dat`,it.t])if(!(await fetch('./models/p/'+f)).ok)bad.push(f)}return bad}'''); check('לכל פריט בעורך יש קבצים ותמונה', not files, files or '')
    core = g.evaluate("import('./js/w3/person.js').then(m=>['m','f'].flatMap(m.coreFiles))"); sw = open(os.path.join(ROOT, 'sw.js')).read(); check('ברירת המחדל שמורה ב־sw.js', not [f for f in core if f"./models/p/{f}'" not in sw], '')
    r = g.evaluate('''async()=>{const W=__shaketDebug.d3.W;const p=W.players[1];const {normLook}=await import('./js/data/looks.js');const f0=fetch;window.fetch=(u,...a)=>String(u).includes('kimono')?Promise.reject(new Error('offline')):f0(u,...a);const was=p.av.tp;const ok=await p.dress({...p.av,tp:'mindfront_kimono'});window.fetch=f0;return [ok,p.av.tp===was,p.body.visible]}'''); check('בלי אינטרנט: בגד חסר לא מפשיט ולא תוקע', r == [False, True, True], r)
    n = g.evaluate("(()=>{const W=__shaketDebug.d3.W;W.frame(.016);return [W.r.info.render.calls,W.r.info.render.triangles]})()"); check('עומס ציור סביר לטלפון', n[0] < 260 and n[1] < 900000, n); check('בלי שגיאות (דמויות)', not g.errs, g.errs or ''); shot(g, 'oldlook'); b.close()

    # המסע השלם: כל המשחקים, כל אחד פעם אחת, ואז הדלת. אחר כך התחלה מחדש
    b, g = page(pw, {**BASE, 'journey': {'stage': 0, 'rounds': 0, 'finished': False}}); sj = lambda k: g.evaluate(f"__shaketDebug.state.{k}"); g.evaluate('__shaketDebug.state.chemOpened=true')  # הפתיחה האוטומטית נבדקת למעלה
    ids = g.evaluate("import('./js/games/index.js').then(m=>m.GAMES.map(x=>x.id))"); seen = []; door_at = None
    for i in range(len(ids)):
        g.evaluate("document.querySelectorAll('.overlay').forEach(o=>o.remove());__shaketDebug.go('home')"); cur = g.evaluate("(()=>{const j=__shaketDebug.state.journey;return j.route[j.stage][j.rounds]})()")
        g.evaluate("document.querySelector('.hud-play .primary').click()"); seen.append(gid2 := g.evaluate('__shaketDebug.ctx.id'))
        g.evaluate("(()=>{window.__f=__shaketDebug.ctx.finish({title:'x',winner:0,entries:[]});window.__t=setInterval(()=>{const b=[...document.querySelectorAll('.overlay .btn')].pop();if(b)b.click();if(document.querySelector('.end3d')){clearInterval(window.__t)}},40)})()")
        g.wait_for_selector('.end3d', timeout=15000)
        if i == 0:  # עוד סיבוב של אותו משחק לא מקדם את המסע
            r0 = sj('journey.rounds'); g.get_by_text('עוד סיבוב של').click(); g.evaluate("(()=>{__shaketDebug.ctx.finish({title:'x',winner:0,entries:[]});window.__t=setInterval(()=>{const b=[...document.querySelectorAll('.overlay .btn')].pop();if(b)b.click();if(document.querySelector('.end3d')){clearInterval(window.__t)}},40)})()"); g.wait_for_selector('.end3d', timeout=15000); check('סיבוב נוסף לא מקדם', sj('journey.rounds') == r0 == 1)
        if door_at is None and sj('chem') >= 100: door_at = i + 1
    check('המסע כולל את כל המשחקים, כל אחד פעם אחת', sorted(seen) == sorted(ids) and len(seen) == len(ids), seen); check('סוף המסע: הדלת', sj('journey.finished') is True)
    check('הכימיה מתמלאת רק לקראת הסוף', door_at is not None and door_at >= len(ids) - 2, door_at)
    g.evaluate("__shaketDebug.go('home')"); g.wait_for_timeout(500); audit(g, 'סוף המסע'); shot(g, 'finish')
    g.locator('.hud-side').get_by_text('מהתחלה').tap(); g.wait_for_timeout(300); g.get_by_text('ביטול').tap(); g.wait_for_timeout(300); check('ביטול לא מאפס', sj('journey.finished') is True)
    g.locator('.hud-side').get_by_text('מהתחלה').tap(); g.wait_for_timeout(300); g.get_by_text('כן, מהתחלה').tap(); g.wait_for_timeout(600)
    check('התחלה מחדש: תחנה 1, כימיה 0, שמות נשמרו', sj('journey.stage') == 0 and sj('journey.rounds') == 0 and sj('chem') == 0 and sj('players[0].name') == BASE['players'][0]['name']); audit(g, 'מסע חדש'); shot(g, 'restart')
    # דילוג על כל השלב מעביר לשלב הבא
    for _ in range(g.evaluate("import('./js/data/journey.js').then(m=>m.STAGES[0].rounds)")): g.locator('.hud-dice').tap(); g.wait_for_timeout(150)
    check('דילוג על כל המשחקים בשלב ממשיך לשלב הבא', sj('journey.stage') == 1 and sj('journey.rounds') == 0)
    # טאבו: אין מילה שחוזרת עד שכל המילים יצאו
    r = g.evaluate("""async()=>{const [d,{default:C},{tabooPool},{state}]=await Promise.all([import('./js/core/deck.js'),import('./js/data/taboo.js'),import('./js/games/taboo.js'),import('./js/core/store.js')]);state.seen.taboo=[];state.decks={};const n=C.length;const out=[];for(const h of ['calm','comp','spicy']){const p=tabooPool(C,h);const k=h==='calm'?p.length:h==='comp'?C.filter(c=>c.h==='comp').length:C.filter(c=>c.h==='spicy').length;for(let i=0;i<k;i++)out.push(d.draw('taboo',p,'mix').w)}return {n,u:new Set(out).size,o:out.length,bad:C.filter(c=>c.f.length!==3||new Set(c.f).size!==3||c.f.some(f=>!f||f===c.w)).length,uw:new Set(C.map(c=>c.w)).size}}""")
    check('טאבו: מעל 500 מילים, בלי חזרות', r['n'] >= 500 and r['u'] == r['o'] == r['n'] == r['uw'] and not r['bad'], r); check('בלי שגיאות (מסע שלם)', not g.errs, g.errs or ''); b.close()

    # בלי תמיכה בתלת־ממד: הכול חייב להמשיך לעבוד
    b, g = page(pw, BASE, args=['--no-sandbox', '--disable-gpu', '--disable-3d-apis', '--disable-background-networking']); g.wait_for_timeout(600)
    check('נפילה חיננית בלי WebGL', g.evaluate('__shaketDebug.d3.status') == 'failed'); audit(g, 'בלי תלת־ממד'); shot(g, 'no3d')
    g.locator('.hud-play .primary').tap(); g.wait_for_timeout(300); check('משחק נפתח בלי תלת־ממד', g.evaluate('__shaketDebug.view') == 'game')
    g.evaluate("__shaketDebug.go('home')"); g.get_by_role('button', name='הולכים למיטה').tap(); g.wait_for_timeout(3000); audit(g, 'חדר שינה בלי תלת־ממד'); b.close()

    # מסך קטן
    b, g = page(pw, BASE, vp=(360, 640)); g.wait_for_timeout(800); audit(g, 'מסך קטן'); shot(g, 'small'); b.close()

print('\nנכשלו:', fails or 'אין'); sys.exit(1 if fails else 0)
