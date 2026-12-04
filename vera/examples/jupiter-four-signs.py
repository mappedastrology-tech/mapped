import os,sys
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0,os.path.join(ROOT,'lib'))
FONTS=os.path.join(ROOT,'fonts')+'/'
import sys; 
from zodiac import *
from realsky import *
JUP=loadclip('jupiter.mp4'); SPC=loadclip('space.mp4')
FPS=30; S={'title':(0,3.0),'intro':(3.0,7.6),'four':(7.6,11.2)}
t0=11.2
for s,_,_ in SIGNS: S[s]=(t0,t0+4.6); t0+=4.6
S['todo']=(t0,t0+5.0); S['list']=(t0+5.0,t0+12.0); END=t0+12.0
def ease(x): x=max(0,min(1,x)); return x*x*(3-2*x)
def fin(t,a,b,f=0.35): return ease((t-a)/f)*ease((b-t)/f)
def jupframe(t):
    i=int(t*24); z=1.0+0.012*t
    return cf(JUP,i,t,zoom=z)  # 720->1080
BG=None
def bgsky(k,lt):
    global BG
    if BG is None: BG=Image.fromarray(SPC[0]).resize((W,H),Image.LANCZOS)
    z=1.25-0.1*ease(lt/4.6); im=BG.resize((int(W*z),int(H*z)),Image.BILINEAR)
    ox=[0.3,0.7,0.5,0.4][k];x=int((im.width-W)*ox);y=int((im.height-H)*0.5)
    im=im.crop((x,y,x+W,y+H)).convert('RGBA');return Image.blend(im,Image.new('RGBA',(W,H),(0,0,0,255)),0.45)
def sign_frame(k,t,lt):
    s=SIGNS[k][0]; im=bgsky(k,lt)
    realconst(im,s,lt,zoom=1.06-0.06*ease(lt/4.6))
    a=ease((lt-0.2)/0.4)
    outl(im,s,96,230,a); screen(im,SIGNS[k][1],SIGNS[k][2],370,ease((lt-0.5)/0.4))
    return im
def four_frame(t,lt):
    im=sky(2+lt*0.3)
    for j,(s,_,_) in enumerate(SIGNS):
        a=ease((lt-0.4-j*0.35)/0.4); cx=180+j*240
        if a>0:
            L=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(L); f=ImageFont.truetype(FONTS+'DejaVuSans.ttf',150)
            w=d.textlength(GLYPH[s],font=f); d.text((cx-w/2,1080),GLYPH[s],font=f,fill=GOLD+(int(255*a),))
            im.alpha_composite(L.filter(ImageFilter.GaussianBlur(10))); im.alpha_composite(L)
            fl=F(TT7,40); d2=ImageDraw.Draw(im); w2=d2.textlength(s,font=fl)
            d2.text((cx-w2/2,1290),s,font=fl,fill=(255,255,255,int(255*a)),stroke_width=4,stroke_fill=(0,0,0,int(255*a)))
    screen(im,'the 4 signs that feel it the most are leo, taurus, scorpio and aquarius.','',520,ease(lt/0.4))
    return im
def spcframe(t):
    a,b=S['todo'][0],END; i=int((t-a)*7.0/(b-a)*24)
    return cf(SPC,i,t,zoom=1.0)
def frame(t):
    if t<S['intro'][1]:
        im=jupframe(t)
        if t<3.0:
            im=Image.blend(im,Image.new('RGBA',(W,H),(0,0,0,255)),0.5*fin(t,-1,3.0,0.4))
            a=fin(t,-1,3.0,0.3); L=JTITLE.copy()
            if a<1: L.putalpha(L.split()[3].point(lambda v:int(v*a)))
            im.alpha_composite(L)
        else:
            lt=t-3.0; screen(im,'jupiter is the planet of luck and growth.','starting december 12, it looks like it\'s moving backward until april.',1420,fin(t,3.0,7.6))
        if t>7.3: im=Image.blend(im,four_frame(t,0),ease((t-7.3)/0.3))
        return im
    if t<S['four'][1]:
        im=four_frame(t,t-S['four'][0])
        if t>S['four'][1]-0.3: im=Image.blend(im,sign_frame(0,t,0),ease((t-S['four'][1]+0.3)/0.3))
        return im
    for k,(s,_,_) in enumerate(SIGNS):
        a,b=S[s]
        if a<=t<b:
            im=sign_frame(k,t,t-a)
            if t>b-0.3:
                nxt=sign_frame(k+1,t,0) if k<3 else spcframe(b)
                im=Image.blend(im,nxt,ease((t-b+0.3)/0.3))
            return im
    im=spcframe(t)
    if t<S['todo'][1]:
        screen(im,'finish what you started before you chase anything new.','pick one plan from this year that stalled, and take one step on it this week.',520,fin(t,S['todo'][0],S['todo'][1]))
    else:
        lt=t-S['list'][0]; L=Image.new('RGBA',(W,H),(0,0,0,int(110*ease(lt/0.4)))); im.alpha_composite(L)
        a=ease(lt/0.4); outl(im,'for the other 8 signs, here is where you will feel it.',56,300,a); others_list(im,a,y0=520)
    return im
if __name__=='__main__':
    import subprocess
    n=int(END*FPS)
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-f','lavfi','-i','anullsrc=r=44100:cl=stereo','-shortest','-c:v','libx264','-pix_fmt','yuv420p','-crf','20','-preset','veryfast','-c:a','aac','jupiter-v1.mp4'],stdin=subprocess.PIPE)
    for i in range(n): p.stdin.write(frame(i/FPS).convert('RGB').tobytes())
    p.stdin.close(); p.wait(); print(END)
