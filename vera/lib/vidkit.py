import os,sys
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0,os.path.join(ROOT,'lib'))
FONTS=os.path.join(ROOT,'fonts')+'/'
import sys,math,random,subprocess,os; 
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageEnhance
from titles2 import FR,CREAM,BUTTER,text_layer,star
W,H,FPS=1080,1920,30
TT7=FONTS+'TikTokSans-700.ttf';TT5=FONTS+'TikTokSans-500.ttf'
F=lambda p,s:ImageFont.truetype(p,s)
GOLD=(230,196,120)
def ease(x): x=max(0,min(1,x)); return x*x*(3-2*x)
# ---------- text ----------
def wrap(d,txt,font,maxw,_m=None):
    _m=_m or maxw
    words=txt.split();lines=[];cur=''
    for w in words:
        t=(cur+' '+w).strip()
        if d.textlength(t,font=font)<=maxw: cur=t
        else: lines.append(cur);cur=w
    lines.append(cur)
    if len(lines)>1 and len(lines[-1].split())<=1 and maxw>_m-120: return wrap(d,txt,font,maxw-60,_m)
    return lines
def outl(im,txt,size,y,alpha,font=None,maxw=880):
    font=font or F(TT7,size);d=ImageDraw.Draw(im);ls=wrap(d,txt,font,maxw);lh=int(size*1.28);sw=max(3,int(size*0.085))
    L=Image.new('RGBA',im.size,(0,0,0,0));ld=ImageDraw.Draw(L)
    for k,l in enumerate(ls):
        w=d.textlength(l,font=font);ld.text((W/2-w/2,y+k*lh),l,font=font,fill=(255,255,255,255),stroke_width=sw,stroke_fill=(0,0,0,255))
    if alpha<1: L.putalpha(L.split()[3].point(lambda v:int(v*alpha)))
    im.alpha_composite(L);return y+len(ls)*lh
def screen(im,big,small,y,a):
    yb=outl(im,big,68,y,a)
    if small: outl(im,small,52,yb+26,a,font=F(TT5,52))
# ---------- title card ----------
def title_layer():
    fb=FR(100,420,100,False,144);fi=FR(100,380,100,True,144)
    L=text_layer([('how to do the',fb,CREAM,600),('sagittarius',fi,BUTTER,712),('new moon ritual',fb,CREAM,824),('tonight.',fb,CREAM,936)])
    d=ImageDraw.Draw(L);star(d,215,668,20,BUTTER);star(d,865,1040,14,BUTTER);star(d,840,615,10,CREAM)
    out=Image.new('RGBA',(W,H),(0,0,0,0));sh=Image.new('RGBA',(W,H),(0,0,0,0));sh.putalpha(L.split()[3].point(lambda v:v*150//255).filter(ImageFilter.GaussianBlur(9)))
    out.alpha_composite(sh,(0,5));out.alpha_composite(L);return out
TITLE=title_layer()
# ---------- sky ----------
r=np.random.default_rng(1);SP=r.random((1100,2))*[W*1.3,H*1.3];SB=r.gamma(1.4,0.5,1100);SD=r.choice([0.4,0.7,1.0],1100)
def sky(t):
    img=np.zeros((H,W))
    P=(SP+np.outer(SD,(4,-9))*t)%[W*1.3,H*1.3]-[W*0.15,H*0.15]
    m=(P[:,0]>=0)&(P[:,0]<W)&(P[:,1]>=0)&(P[:,1]<H)
    img[P[m,1].astype(int),P[m,0].astype(int)]=SB[m]*SD[m]*(0.7+0.3*np.sin(t*2.5+SP[m,0]))
    s=np.asarray(Image.fromarray(np.clip(img*255,0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.1))).astype(float)/255*2.2
    yy=np.linspace(0,1,H)[:,None,None]
    base=np.array([0.03,0.035,0.07])*(1-yy)+np.array([0.015,0.02,0.06])*yy+s[...,None]*np.array([0.9,0.92,1.0])
    return Image.fromarray((np.clip(base,0,1)*255).astype('uint8')).convert('RGBA')
def moon(im,t,cx,cy,R=360,a=1.0):
    L=Image.new('RGBA',(W,H),(0,0,0,0))
    hl=Image.new('L',(W,H),0);ImageDraw.Draw(hl).ellipse((cx-R-50,cy-R-50,cx+R+50,cy+R+50),fill=int(55*a))
    halo=Image.new('RGBA',(W,H),(120,130,175,0));halo.putalpha(hl.filter(ImageFilter.GaussianBlur(45)));L.alpha_composite(halo)
    body=Image.new('RGBA',(W,H),(0,0,0,0));ImageDraw.Draw(body).ellipse((cx-R,cy-R,cx+R,cy+R),fill=(13,14,23,int(255*a)));L.alpha_composite(body)
    rim=Image.new('L',(W,H),0);rd=ImageDraw.Draw(rim);rd.ellipse((cx-R,cy-R,cx+R,cy+R),fill=255);rd.ellipse((cx-R+18,cy-R-8,cx+R+6,cy+R-4),fill=0)
    g=Image.new('RGBA',(W,H),(205,210,235,0));g.putalpha(rim.filter(ImageFilter.GaussianBlur(9)).point(lambda v:int(v*0.8*a)));L.alpha_composite(g)
    im.alpha_composite(L)
SAG=[(0.10,0.55),(0.30,0.45),(0.48,0.52),(0.44,0.70),(0.24,0.74),(0.10,0.55),(0.30,0.45),(0.40,0.28),(0.48,0.52),(0.68,0.46),(0.86,0.34),(0.68,0.46),(0.78,0.64)]
def polyline_partial(d,pts,frac,col,width):
    segs=list(zip(pts[:-1],pts[1:]));lens=[math.dist(a,b) for a,b in segs];tot=sum(lens);left=frac*tot
    for (a,b),l in zip(segs,lens):
        if left<=0: break
        f=min(1,left/l);d.line([a,(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f)],fill=col,width=width);left-=l
def constellation(im,prog,a=1.0,box=(90,980,990,1560)):
    x0,y0,x1,y1=box;pts=[(x0+x*(x1-x0),y0+y*(y1-y0)) for x,y in SAG]
    L=Image.new('RGBA',(W,H),(0,0,0,0));d=ImageDraw.Draw(L)
    polyline_partial(d,pts,prog,GOLD+(int(150*a),),3)
    for p in set(pts):
        d.ellipse((p[0]-7,p[1]-7,p[0]+7,p[1]+7),fill=(255,240,200,int(230*a*min(1,prog*3))))
    glow=L.filter(ImageFilter.GaussianBlur(6));im.alpha_composite(glow);im.alpha_composite(L)
def glyph(im,prog,a=1.0,cx=540,cy=1260,s=300):
    # sagittarius: diagonal arrow, arrowhead, crossbar
    strokes=[[(cx-s,cy+s),(cx+s,cy-s)],[(cx+s*0.15,cy-s),(cx+s,cy-s),(cx+s,cy-s*0.15)],[(cx-s*0.55,cy-s*0.05),(cx+s*0.05,cy+s*0.55)]]
    L=Image.new('RGBA',(W,H),(0,0,0,0));d=ImageDraw.Draw(L)
    n=len(strokes)
    for i,st in enumerate(strokes):
        f=max(0,min(1,prog*n-i));
        if f>0: polyline_partial(d,st,f,GOLD+(int(255*a),),18)
    im.alpha_composite(L.filter(ImageFilter.GaussianBlur(14)));im.alpha_composite(L.filter(ImageFilter.GaussianBlur(4)));im.alpha_composite(L)
# ---------- photo with handheld drift ----------
UNLIT=Image.open(os.path.join(ROOT,'assets','unlit.png')).convert('RGB')
def handheld(src,t,zoom=1.06,amp=10):
    sw,sh=src.size;sc=max(W/sw,H/sh)*zoom
    dx=amp*(math.sin(t*0.9)+0.5*math.sin(t*2.3+1));dy=amp*(math.cos(t*0.7)+0.4*math.sin(t*1.9+2))
    im=src.resize((int(sw*sc),int(sh*sc)),Image.BILINEAR)
    x=(im.width-W)//2+dx;y=(im.height-H)//2+dy
    return im.crop((int(x),int(y),int(x)+W,int(y)+H)).convert('RGBA')
def vignette_dark(im,amt):
    yy,xx=np.mgrid[0:H,0:W];d=np.sqrt(((xx-W/2)/(W*0.7))**2+((yy-H*0.55)/(H*0.6))**2)
    return d
VIG=None
def darken(im,k):
    return Image.blend(im.convert('RGB'),Image.new('RGB',im.size,(0,0,0)),k).convert('RGBA')
# ---------- items ----------
from scipy import ndimage
_it=Image.open(os.path.join(ROOT,'assets','items.png')).convert('RGBA');_a=np.asarray(_it)[...,3]
_lab,_n=ndimage.label(_a>20);_objs=ndimage.find_objects(_lab)
_comps=sorted([(s,i+1) for i,s in enumerate(_objs) if (s[0].stop-s[0].start)*(s[1].stop-s[1].start)>20000],key=lambda z:z[0][1].start)
ITEMS=[]
for (sl,lab) in _comps:
    crop=_it.crop((sl[1].start,sl[0].start,sl[1].stop,sl[0].stop))
    m=(_lab[sl]==lab);arr=np.asarray(crop).copy();arr[...,3]=arr[...,3]*m;ITEMS.append(Image.fromarray(arr))
def sticker(img,h):
    s=h/img.height;img=img.resize((int(img.width*s),int(img.height*s)),Image.LANCZOS)
    a=img.split()[3];pad=22
    big=Image.new('L',(img.width+2*pad,img.height+2*pad),0);big.paste(a,(pad,pad));border=big.filter(ImageFilter.MaxFilter(25))
    out=Image.new('RGBA',big.size,(0,0,0,0))
    sh=Image.new('RGBA',big.size,(0,0,0,0));sh.putalpha(border.point(lambda v:int(v*0.45)).filter(ImageFilter.GaussianBlur(10)));out.alpha_composite(sh,(0,8))
    wb=Image.new('RGBA',big.size,(255,255,255,0));wb.putalpha(border);out.alpha_composite(wb);out.alpha_composite(img,(pad,pad));return out
STICK=[sticker(ITEMS[0],250),sticker(ITEMS[1],210),sticker(ITEMS[2],250)]
def pop(t):  # overshoot scale
    if t<=0: return 0
    if t>=0.45: return 1
    x=t/0.45; return 1+1.7*(x-1)**3+0.7*(x-1)**2 if False else (1-math.cos(x*math.pi*1.5)*math.exp(-x*4)) 
def items_layer(im,t0,t,positions=((210,1180),(540,1240),(870,1180)),rots=(-6,4,7)):
    for k,(st,(cx,cy),rot) in enumerate(zip(STICK,positions,rots)):
        s=pop(t-t0-k*0.55)
        if s<=0: continue
        w=max(1,int(st.width*s));h=max(1,int(st.height*s))
        g=st.resize((w,h),Image.BICUBIC).rotate(rot,expand=True,resample=Image.BICUBIC)
        im.alpha_composite(g,(int(cx-g.width/2),int(cy-g.height/2)))
# ---------- breath ----------
def breath(im,t,period=4.0):
    ph=(t%period)/period;inhale=ph<0.5;k=ease(ph/0.5) if inhale else 1-ease((ph-0.5)/0.5)
    R=150+170*k;cx,cy=540,1250
    L=Image.new('RGBA',(W,H),(0,0,0,0));d=ImageDraw.Draw(L)
    d.ellipse((cx-R,cy-R,cx+R,cy+R),fill=(255,214,150,int(70+60*k)))
    im.alpha_composite(L.filter(ImageFilter.GaussianBlur(40+30*k)))
    L2=Image.new('RGBA',(W,H),(0,0,0,0));d2=ImageDraw.Draw(L2);d2.ellipse((cx-R*0.62,cy-R*0.62,cx+R*0.62,cy+R*0.62),outline=(255,236,200,150),width=4)
    im.alpha_composite(L2.filter(ImageFilter.GaussianBlur(2)))

HOUSES=["you, your body and how you come across","money and what you own","how you talk, learn and get around town","home and family","fun, dating and making things","your daily routine and health habits","your partner or close one-on-ones","shared money, debt and trust","travel, school and big beliefs","your work and reputation","friends and groups","rest and time alone"]
def wheel(im,cx,cy,R,a=1.0,hi=None):
    L=Image.new('RGBA',(W,H),(0,0,0,0));d=ImageDraw.Draw(L);col=GOLD+(int(140*a),)
    d.ellipse((cx-R,cy-R,cx+R,cy+R),outline=col,width=3);d.ellipse((cx-R*0.35,cy-R*0.35,cx+R*0.35,cy+R*0.35),outline=col,width=2)
    f=F(TT7,int(R*0.13))
    for k in range(12):
        ang=math.pi+k*math.pi/6  # house 1 starts at left, counterclockwise
        d.line((cx+R*0.35*math.cos(ang),cy-R*0.35*math.sin(ang)*-1,cx+R*math.cos(ang),cy+R*math.sin(ang)),fill=col,width=2)
    for k in range(12):
        mid=math.pi+ (k+0.5)*math.pi/6
        x=cx+R*0.68*math.cos(mid);y=cy-R*0.68*math.sin(mid)
        t=str(k+1);w=d.textlength(t,font=f);d.text((x-w/2,y-f.size*0.6),t,font=f,fill=(255,240,210,int(230*a)))
    im.alpha_composite(L)
def house_list(im,a,y0=520):
    d=ImageDraw.Draw(im);fb=F(TT7,40);fr=F(TT5,40);y=y0
    x0=110
    L=Image.new('RGBA',im.size,(0,0,0,0));ld=ImageDraw.Draw(L)
    for k,txt in enumerate(HOUSES):
        n=str(k+1)
        ld.text((x0,y),n,font=fb,fill=(255,255,255,255),stroke_width=4,stroke_fill=(0,0,0,255))
        ld.text((x0+70,y),txt+'.',font=fr,fill=(255,255,255,255),stroke_width=4,stroke_fill=(0,0,0,255))
        y+=62
    if a<1: L.putalpha(L.split()[3].point(lambda v:int(v*a)))
    im.alpha_composite(L)
