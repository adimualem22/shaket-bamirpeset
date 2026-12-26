"""מצלם את התמונות הקטנות של עורך הדמות מתוך האפליקציה עצמה אל models/t.
python3 tools/thumbs.py   (אחרי כל שינוי ב־js/data/looks.js או בדמויות)"""
import base64, functools, http.server, io, json, os, shutil, socketserver, threading
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = ROOT + '/models/t'; shutil.rmtree(OUT, ignore_errors=True); os.makedirs(OUT)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Q, directory=ROOT)); srv.daemon_threads = True; threading.Thread(target=srv.serve_forever, daemon=True).start()
JS = """async([sex,key,v])=>{const T=await import('./js/vendor/three.js');const W=__shaketDebug.d3.W;const {normLook,defaultLook}=await import('./js/data/looks.js');window.requestAnimationFrame=()=>0;const i=sex==='f'?1:0;const p=W.players[i];
const top=sex==='f'?'toigo_camisole_top':'elvs_crude_t-shirt_male';const extra={hs:{hc:sex==='f'?9:1,fh:'none'},fh:{},acc:{hc:sex==='f'?9:1},tp:{top:-1,bot:-1},lg:{tp:top,top:6,bot:-1},sh:{tp:sex==='f'?'toigo_cut_out_dress':'male_casualsuit04'}}[key];
const av=normLook(sex,{...defaultLook(sex),...extra,[key]:v});await p.dress(av,0);W.dpr=1;W.setMode('solo',{p:i,bare:true});W.resize(192,192,{top:0,bottom:0});p.set('idle');for(let k=0;k<60;k++){p.t=.6;p.update(.05)}p.nextBlink=2;p.holdGlass=false;
W.solo.children.forEach(o=>{if(o.isMesh)o.visible=false});W.solo.background=new T.Color('#4a3c96');const y=p.eyeY;const s=p.scale;const [cy,d]=key==='tp'?[y*.5+.05,3.2]:key==='lg'?[y*.3,2.0]:key==='sh'?[.13,.95]:key==='fh'?[y-.05,.62]:[y+(key==='acc'?.045:-.03),key==='acc'?.86:.8];p.root.rotation.y=key==='sh'?.7:.35;W.soloCam.zoom=key==='tp'?1.12:1;W.soloCam.position.set(0,cy+(key==='sh'?.35:.02),d);W.soloCam.lookAt(0,cy,0);W.soloCam.aspect=1;W.soloCam.updateProjectionMatrix();p.root.updateMatrixWorld(true);W.r.render(W.solo,W.soloCam);W.r.render(W.solo,W.soloCam);return W.canvas.toDataURL('image/png')}"""
n = 0; ims = []
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); c = b.new_context(viewport={'width': 412, 'height': 780}, service_workers='block')
    c.add_init_script("localStorage.setItem('shaket-bamirpeset-v1',JSON.stringify({setupDone:true,mode:'free',players:[{name:'',g:'m'},{name:'',g:'f'}]}))"); g = c.new_page()
    g.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html'); g.wait_for_function("window.__shaketDebug&&__shaketDebug.d3.status!=='loading'", timeout=60000)
    L = g.evaluate("import('./js/data/looks.js').then(({LOOKS,ACCS})=>['m','f'].flatMap(s=>[...Object.entries(LOOKS[s]),['acc',ACCS[s]]].flatMap(([k,o])=>o.map(([v])=>[s,k,v]))))")
    for s, k, v in L:
        im = Image.open(io.BytesIO(base64.b64decode(g.evaluate(JS, [s, k, v]).split(',')[1]))).convert('RGB').resize((128, 128), Image.LANCZOS); im.save(f'{OUT}/{s}_{k}_{v}.webp', quality=78, method=6); ims.append(im); n += 1
    b.close()
print(n, 'thumbs', sum(os.path.getsize(f'{OUT}/{f}') for f in os.listdir(OUT)) // 1024, 'KB')
if os.environ.get('SHEET'):
    S = Image.new('RGB', (15 * 128, (n + 14) // 15 * 128)); [S.paste(i, (k % 15 * 128, k // 15 * 128)) for k, i in enumerate(ims)]; S.save(os.environ['SHEET'])
