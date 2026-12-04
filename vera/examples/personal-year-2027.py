import os,sys
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0,os.path.join(ROOT,'lib'))
FONTS=os.path.join(ROOT,'fonts')+'/'
import sys, numpy as np, subprocess, textwrap, math
from PIL import Image, ImageDraw, ImageFont, ImageOps, ImageFilter
W,H,FPS=1080,1920,30
BG=(26,21,17);CR=(241,230,210);GD=(217,180,106)
SER='/home/claude/vid/instrument-serif-latin-400-normal.ttf';SERI='/home/claude/vid/instrument-serif-latin-400-italic.ttf';SANS='/home/claude/vid/dm-sans-latin-500-normal.ttf'
F=lambda p,s:ImageFont.truetype(p,s)
# background: star chart, inverted to gold lines on ink
src=Image.open('/home/claude/mapped-hq/assets/art/lib147-sky.jpg').convert('L')
sw,sh_=src.size;r=int(min(sw,sh_)*0.43);cx,cy=sw//2,int(sh_*0.47)
sq=src.crop((cx-r,cy-r,cx+r,cy+r))
inv=ImageOps.autocontrast(ImageOps.invert(sq),cutoff=2)
D=1900;big=inv.resize((D,D),Image.LANCZOS)
a=np.asarray(big).astype(float)/255.0
a=np.clip((a-0.25)/0.75,0,1)*0.42
yy0,xx0=np.mgrid[0:D,0:D];rr=np.sqrt((xx0-D/2)**2+(yy0-D/2)**2)/(D/2);a*=np.clip((1-rr)/0.06,0,1)
col=np.zeros((D,D,3))
for c in range(3): col[...,c]=BG[c]*(1-a)+GD[c]*a
chart=Image.fromarray(col.astype('uint8'))
# vignette
yy,xx=np.mgrid[0:H,0:W];d=np.sqrt(((xx-W/2)/(W*0.75))**2+((yy-H/2)/(H*0.6))**2);vig=np.clip(1-(d-0.35)*0.9,0.25,1)[...,None]
HOOK="how to calculate your personal year number for 2027."
BODY=["in numerology, your personal year number is the theme of your year.|it runs in a cycle from 1 to 9, and each new year moves you one step.","all you need is the month and day you were born.","add the digits of your birth month.|december is 12, so 1 + 2 = 3.","add the digits of your birth day.|the 25th is 2 + 5 = 7.","add 2 for 2027.|2 + 0 + 2 + 7 = 11, and 1 + 1 = 2.","add all three together.|3 + 7 + 2 = 12.","keep adding until you land on one number.|1 + 2 = 3, so december 25th is a 3."]
LIST=[("1","you start the new thing."),("2","you slow down and partner up."),("3","you say yes and get seen."),("4","you build the foundation."),("5","you change it up and travel."),("6","you take care of home and people."),("7","you go quiet and study."),("8","you go after money and credit."),("9","you finish and let go.")]
END="what number did you get?"
T_HOOK=2.6;T_LINE=3.4;T_LIST=6.5;T_END=2.8
segs=[('hook',0,T_HOOK)];t=T_HOOK
for i,b in enumerate(BODY): segs.append(('body'+str(i),t,t+T_LINE));t+=T_LINE
segs.append(('list',t,t+T_LIST));t+=T_LIST;segs.append(('end',t,t+T_END));t+=T_END
DUR=t
TT7=FONTS+'TikTokSans-700.ttf';TT5=FONTS+'TikTokSans-500.ttf'
CX=W/2;MAXW=860
def wrap(draw,txt,font,maxw):
    words=txt.split();lines=[];cur=''
    for w in words:
        tt=(cur+' '+w).strip()
        if draw.textlength(tt,font=font)<=maxw: cur=tt
        else: lines.append(cur);cur=w
    lines.append(cur)
    if len(lines)>1 and len(lines[-1].split())<=2 and maxw>400: return wrap(draw,txt,font,maxw-60)
    return lines
def boxed(im,txt,size,y,alpha):
    # TikTok "background" text style: white rounded box per line, black bold text
    d=ImageDraw.Draw(im);font=F(TT7,size);ls=wrap(d,txt,font,MAXW)
    asc,desc=font.getmetrics();lh=int((asc+desc)*1.18)
    for k,l in enumerate(ls):
        w=d.textlength(l,font=font);x=CX-w/2;yy=y+k*lh
        # box covers the full ascent and descent so y, g, p are never cut
        d.rounded_rectangle((x-24,yy-10,x+w+24,yy+asc+desc+10),radius=16,fill=(255,255,255,int(255*alpha)))
        d.text((x,yy),l,font=font,fill=(0,0,0,int(255*alpha)))
    return y+len(ls)*lh
def classic(im,txt,size,y,alpha,font=None):
    # TikTok "classic" style: white bold text with a soft dark shadow
    font=font or F(TT7,size);d=ImageDraw.Draw(im);ls=wrap(d,txt,font,MAXW);lh=int(size*1.25)
    sh=Image.new('RGBA',im.size,(0,0,0,0));sd=ImageDraw.Draw(sh)
    for k,l in enumerate(ls):
        w=d.textlength(l,font=font);sd.text((CX-w/2+2,y+k*lh+3),l,font=font,fill=(0,0,0,int(170*alpha)))
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(3)))
    d=ImageDraw.Draw(im)
    for k,l in enumerate(ls):
        w=d.textlength(l,font=font);d.text((CX-w/2,y+k*lh),l,font=font,fill=(255,255,255,int(255*alpha)))
    return y+len(ls)*lh
rng=np.random.default_rng(7)
import galaxy
sys.path.insert(0,'/home/claude/vid/mock')
from titles2 import FR,CREAM as SCR_,BUTTER,text_layer,star
from nums import numbers_layer
def outl(im,txt,size,y,alpha,font=None):
    # TikTok classic text: white with a black outline
    font=font or F(TT7,size);d=ImageDraw.Draw(im);ls=wrap(d,txt,font,MAXW);lh=int(size*1.28);sw=max(3,int(size*0.085))
    L=Image.new('RGBA',im.size,(0,0,0,0));ld=ImageDraw.Draw(L)
    for k,l in enumerate(ls):
        w=d.textlength(l,font=font);ld.text((CX-w/2,y+k*lh),l,font=font,fill=(255,255,255,255),stroke_width=sw,stroke_fill=(0,0,0,255))
    if alpha<1: L.putalpha(L.split()[3].point(lambda v:int(v*alpha)))
    im.alpha_composite(L);return y+len(ls)*lh
fb=FR(118,420,100,False,144);fi=FR(118,380,100,True,144)
HL=text_layer([('how to',fb,SCR_,600),('calculate your',fb,SCR_,722),('personal year',fb,SCR_,844),('number',fb,SCR_,966),('for 2027',fi,BUTTER,1088)])
_d=ImageDraw.Draw(HL);star(_d,300,1150,22,BUTTER);star(_d,800,640,16,BUTTER);star(_d,840,1180,11,SCR_)
_sh=Image.new('RGBA',(W,H),(0,0,0,0));_sh.putalpha(HL.split()[3].point(lambda v:v*150//255).filter(ImageFilter.GaussianBlur(9)))
HOOKL=Image.new('RGBA',(W,H),(0,0,0,0));HOOKL.alpha_composite(_sh,(0,5));HOOKL.alpha_composite(HL)
def frame(t):
    g=galaxy.render(t,DUR)
    arr=np.asarray(g).astype(float)
    arr+=rng.normal(0,5,(H//2,W//2,1)).repeat(2,0).repeat(2,1)
    im=Image.fromarray(np.clip(arr,0,255).astype('uint8')).convert('RGBA')
    im.alpha_composite(numbers_layer(t))
    for name,a0,a1 in segs:
        if not(a0<=t<a1): continue
        k=min(1,(t-a0)/0.3,(a1-t)/0.25 if name!='end' else 1)
        if name=='hook':
            L=HOOKL if k>=1 else HOOKL.copy()
            if k<1: L.putalpha(HOOKL.split()[3].point(lambda v:int(v*k)))
            im.alpha_composite(L)
        else:
            outl(im,HOOK,44,280,1)
            if name.startswith('body'):
                i=int(name[4:]);pp=BODY[i].split('|');yb=outl(im,pp[0],70,840,k)
                if len(pp)>1: outl(im,pp[1],54,yb+34,k,font=F(TT5,54))
            elif name=='list':
                y=540;d=ImageDraw.Draw(im);fb2=F(TT7,50);fr2=F(TT5,50)
                bw=max(d.textlength(num+'  ',font=fb2)+d.textlength(txt,font=fr2) for num,txt in LIST);x0=W/2-bw/2
                for n,(num,txt) in enumerate(LIST):
                    kk=max(0,min(1,(t-a0-n*0.12)/0.3))*min(1,(a1-t)/0.25)
                    if kk<=0: y+=100;continue
                    L=Image.new('RGBA',im.size,(0,0,0,0));ld=ImageDraw.Draw(L)
                    ld.text((x0,y),num,font=fb2,fill=(255,255,255,255),stroke_width=4,stroke_fill=(0,0,0,255))
                    ld.text((x0+d.textlength(num+'  ',font=fb2),y),txt,font=fr2,fill=(255,255,255,255),stroke_width=4,stroke_fill=(0,0,0,255))
                    if kk<1: L.putalpha(L.split()[3].point(lambda v:int(v*kk)))
                    im.alpha_composite(L);y+=100
            elif name=='end':
                outl(im,END,76,860,k)
    return im.convert('RGB')
p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-f','lavfi','-i','anullsrc=r=44100:cl=stereo','-shortest','-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-c:a','aac','-movflags','+faststart','/home/claude/vid/2027-number-v6raw.mp4'],stdin=subprocess.PIPE)
n=int(DUR*FPS)
for i in range(n):
    fr=frame(i/FPS);p.stdin.write(fr.tobytes())
    if i in (int(1.5*FPS),int(5*FPS),int(15*FPS),int((DUR-T_END-3)*FPS),int((DUR-1)*FPS)): fr.save(f'/home/claude/vid/v6_{i:04d}.jpg',quality=80)
p.stdin.close();p.wait();print('dur',DUR,'frames',n)
