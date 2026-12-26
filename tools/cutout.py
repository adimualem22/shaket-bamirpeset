# צילום של דמות על רקע ירוק -> תמונה שקופה למשחק.
# python3 tools/cutout.py <תמונה> <m|f> <idle|back|win|sad|drunk>   (צריך opencv, numpy, pillow)
# גודל האדם נקבע לפי מה שנרשם ב־models/ph/index.json: m = גובה הדמות במטרים, p = פיקסלים למטר במקור
import sys, cv2, numpy as np
def key(im, shoes=None):
    im=im.astype(np.float32); H,W=im.shape[:2]
    b,g,r=cv2.split(im); mx=np.maximum(r,b)
    q=(g-mx)/np.maximum(g,12)
    # רקע בטוח: ירוק ורחוק מהדמות; ממלאים את הדמות מהסביבה
    sure=((q>.24)&(g>60)).astype(np.uint8); sure=cv2.erode(sure,np.ones((15,15)))
    S=8; sm=lambda a:cv2.resize(a,(W//S,H//S),interpolation=cv2.INTER_AREA)
    w=sm(sure.astype(np.float32)); acc=[sm(c*sure) for c in (b,g,r)]
    def fill(sig):
        d=cv2.GaussianBlur(w,(0,0),sig); return [cv2.GaussianBlur(a,(0,0),sig)/np.maximum(d,1e-6) for a in acc],d
    bg,d=fill(3)
    for s in (8,20,50):
        f,d2=fill(s); m=np.clip(d/.15,0,1); bg=[x*m+y*(1-m) for x,y in zip(bg,f)]; d=np.maximum(d,d2*.9)
    B=cv2.merge([cv2.resize(x.astype(np.float32),(W,H),interpolation=cv2.INTER_CUBIC) for x in bg])
    bq=(B[...,1]-np.maximum(B[...,0],B[...,2]))/B[...,1]
    k=q/bq
    a=np.clip((.86-k)/(.86-.12),0,1)
    # כהה ולא ירוק באמת (קפלי ג'ינס, נעל שחורה) זה לא רקע
    dark=np.clip(((g-mx)-7)/12,0,1); a=np.maximum(a,1-dark)
    # חורים זעירים בתוך הגוף נסגרים; רווח אמיתי בין יד לגוף נשאר
    hn,hl,hs,_=cv2.connectedComponentsWithStats((a<.6).astype(np.uint8),connectivity=4)
    small=np.isin(hl,[i for i in range(1,hn) if hs[i,4]<260]); a[small]=1
    # חלק לבן או מבריק שהירוק משתקף בו: רחוק מהרקע האמיתי = גוף מלא
    tb=((k>.72)&(g-mx>16)).astype(np.uint8); tb=cv2.morphologyEx(tb,cv2.MORPH_OPEN,np.ones((7,7))); far=cv2.distanceTransform(1-tb,cv2.DIST_L2,5)
    a=np.maximum(a,np.clip((far-7)/5,0,1)*(cv2.boxFilter(a,-1,(41,41))>.5))
    # נעליים מבריקות שהירוק משתקף בהן: כהה בהרבה מהרצפה = נעל
    if shoes: L=im@np.float32([.114,.587,.299]); LB=B@np.float32([.114,.587,.299]); s_=np.clip((.66-cv2.GaussianBlur(L,(0,0),1.5)/LB)/.1,0,1); s_=cv2.morphologyEx(s_,cv2.MORPH_CLOSE,np.ones((shoes[1],)*2)); s_[:shoes[0]]=0; a=np.maximum(a,s_); far=np.where(s_>.5,30,far).astype(np.float32)
    # רק הגוף הגדול ומה שמחובר אליו
    n,l,st,_=cv2.connectedComponentsWithStats((a>.25).astype(np.uint8)); big=1+np.argmax(st[1:,4]); keep=cv2.dilate((l==big).astype(np.uint8),np.ones((5,5))); a*=keep
    # צבע בקצוות: נמשך מבפנים, כדי שלא יישאר קו ירוק
    A=a[...,None]
    F=im.copy(); F[...,1]=np.minimum(F[...,1],np.maximum(F[...,0],F[...,2])*1.0)
    near=np.clip(1-(far-4)/14,0,1); cap=(im[...,0]+im[...,2])/2*1.04; F[...,1]=np.where(F[...,1]>cap,F[...,1]*(1-near)+cap*near,F[...,1])
    solid=cv2.erode((a>.97).astype(np.uint8),np.ones((5,5))).astype(np.float32)
    num=np.zeros_like(im); den=np.zeros((H,W),np.float32)
    for s_,wt in ((1.6,1),(4,.02),(10,.0004)):
        num+=wt*cv2.GaussianBlur(F*solid[...,None],(0,0),s_); den+=wt*cv2.GaussianBlur(solid,(0,0),s_)
    inner=num/np.maximum(den,1e-7)[...,None]
    edge=(1-solid)*np.clip((1-cv2.erode(a,np.ones((3,3))))*1.5,0,1)
    F=F*(1-edge[...,None])+inner*edge[...,None]; F=np.clip(F,0,255)
    a=np.clip((a-.12)/.85,0,1)
    out=np.dstack([F,a*255]).astype(np.uint8)
    return out,a

if __name__=='__main__':
    out,a=key(cv2.imread(sys.argv[1])); H,W=a.shape
    ys,xs=np.where(a>.5); y0,y1,x0,x1=ys.min(),ys.max(),xs.min(),xs.max(); 
    import json, os
    from PIL import Image
    root=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'models','ph'); fn=os.path.join(root,'index.json')
    idx=json.load(open(fn)) if os.path.exists(fn) else {}
    sex,pose=sys.argv[2:4]; tall={'m':1.80,'f':1.72}[sex]; me=idx.setdefault(sex,{})
    # קנה המידה נקבע בתנוחת הבסיס; תנוחה אחרת מאותו צילום שומרת עליו (אפשר לתקן עם פרמטר רביעי)
    ppm=(y1-y0)/tall if pose=='idle' else me['idle']['p']*(float(sys.argv[4]) if len(sys.argv)>4 else 1)
    x0,x1,y0,y1=max(0,x0-8),min(W,x1+9),max(0,y0-8),min(H,y1+5); out=out[y0:y1,x0:x1]
    feet=a[int(y1-0.1*(y1-y0)):y1,x0:x1]; fx=np.where(feet>.5)[1]; ax=(fx.min()+fx.max())/2/(x1-x0)
    K=1400/2280; o=cv2.cvtColor(out,cv2.COLOR_BGRA2RGBA).astype(np.float32); o[...,:3]*=o[...,3:]/255
    o=cv2.resize(o,None,fx=K,fy=K,interpolation=cv2.INTER_AREA); o[...,:3]/=np.maximum(o[...,3:]/255,1e-3)
    al=o[...,3]; w=(al>200).astype(np.float32); n=cv2.GaussianBlur(o[...,:3]*w[...,None],(0,0),5); d=cv2.GaussianBlur(w,(0,0),5); fillc=n/np.maximum(d,1e-4)[...,None]; o[...,:3]=np.where((al<12)[...,None],fillc,o[...,:3]) # בלי שוליים כהים
    Image.fromarray(np.clip(o,0,255).astype(np.uint8),'RGBA').save(os.path.join(root,f'{sex}_{pose}.webp'),quality=88,method=6,exact=True)
    me[pose]={'w':round((x1-x0)/ppm,4),'h':round((y1-y0)/ppm,4),'ax':round(float(ax),4),'p':round(ppm,2)}
    json.dump(idx,open(fn,'w'),indent=1); print(me[pose])
