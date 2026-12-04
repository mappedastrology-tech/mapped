import os,sys
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0,os.path.join(ROOT,'lib'))
FONTS=os.path.join(ROOT,'fonts')+'/'
from vidkit import *
import subprocess
# load clip frames
p=subprocess.run(['ffmpeg','-v','error','-i','/home/claude/nm/light.mp4','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True)
CL=np.frombuffer(p.stdout,np.uint8).reshape(-1,1280,720,3);NC=len(CL);CFPS=24
def clipframe(i,zoom=1.03,t=0):
    im=Image.fromarray(CL[max(0,min(NC-1,i))]).resize((int(W*zoom),int(H*zoom)),Image.LANCZOS)
    dx=6*math.sin(t*0.8);dy=6*math.cos(t*0.6)
    x=(im.width-W)//2+dx;y=(im.height-H)//2+dy
    return im.crop((int(x),int(y),int(x)+W,int(y)+H)).convert('RGBA')
FIRST=Image.fromarray(CL[0])
def first_held(t): return handheld(FIRST,t,zoom=1.03,amp=6)
LIT0=int(5.6*CFPS);LIT1=NC-1
def lit_loop(t):
    span=LIT1-LIT0;k=int(t*CFPS)%(2*span);i=LIT0+(k if k<span else 2*span-k)
    return clipframe(i,t=t)
def loadclip(path):
    p=subprocess.run(['ffmpeg','-v','error','-i',path,'-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True)
    return np.frombuffer(p.stdout,np.uint8).reshape(-1,1280,720,3)
WR=loadclip('/home/claude/nm/write.mp4');FO=loadclip('/home/claude/nm/fold.mp4')
def cf(arr,i,t,zoom=1.03,box=None):
    fr=Image.fromarray(arr[max(0,min(len(arr)-1,i))])
    if box: fr=fr.crop(box)
    im=fr.resize((int(W*zoom),int(H*zoom)),Image.LANCZOS)
    dx=6*math.sin(t*0.8);dy=6*math.cos(t*0.6);x=(im.width-W)//2+dx;y=(im.height-H)//2+dy
    return im.crop((int(x),int(y),int(x)+W,int(y)+H)).convert('RGBA')
# close-up of the flame from the end of the fold clip (box keeps 9:16)
FLAME_BOX=(230,290,230+270,290+480)
def flame_loop(t):
    a0=int(5.2*24);a1=len(FO)-1;span=a1-a0;k=int(t*24)%(2*span);i=a0+(k if k<span else 2*span-k)
    return cf(FO,i,t,zoom=1.0,box=FLAME_BOX)
S=[('title',0,3.0),('newmoon',3.0,6.0),('const',6.0,9.5),('arrow',9.5,13.5),('houses',13.5,19.0),('items',19.0,22.0),('breath',22.0,30.0),('light',30.0,37.0),
   ('write',37.0,42.5),('fold',42.5,46.5),('s3',46.5,50.5),('s4',50.5,55.0),('end',55.0,58.0)]
DUR=S[-1][2]
STEPS={'s3':('sit with the candle for ten minutes.','leave your phone in another room for this part.'),
 's4':('read your three things again every morning until the full moon.','the full moon is december 23, so you have about two weeks.'),
 'end':('what are you making more room for?','')}
def fa(t,a0,a1,fi=0.3,fo=0.25): return max(0,min(1,(t-a0)/fi,(a1-t)/fo))
def frame(t):
    for name,a0,a1 in S:
        if a0<=t<a1: break
    lt=t-a0
    if name in ('title','newmoon','const','arrow','houses'):
        im=sky(t)
        ma=1.0 if name in('title','newmoon') else (0.6 if name=='const' else 0.25)
        if name in ('title','newmoon','const'): moon(im,t,700,520-t*14,a=ma)
        if name=='title':
            k=fa(t,a0,a1,0.4,0.3);L=TITLE
            if k<1: L=TITLE.copy();L.putalpha(TITLE.split()[3].point(lambda v:int(v*k)))
            im.alpha_composite(L)
        if name=='newmoon': screen(im,'a new moon is the night to decide what you want for the next two weeks.','',300,fa(t,a0,a1))
        if name=='const':
            constellation(im,ease(lt/2.4));screen(im,'this one is in sagittarius, so the theme is freedom.','think more room, more travel and more learning.',300,fa(t,a0,a1))
        if name=='arrow':
            constellation(im,1.0,a=max(0.25,1-lt/1.0));glyph(im,ease(lt/1.8),cy=1300)
            screen(im,'find this arrow in your birth chart.','your chart is split into 12 numbered slices called houses. look at which number the arrow sits in.',260,fa(t,a0,a1))
        if name=='houses':
            k=fa(t,a0,a1);wheel(im,540,1480,330,a=0.5*k);outl(im,'here is where you want more room, by house.',60,300,k);house_list(im,k,y0=470)
        if name=='houses' and t>a1-0.7:
            im=Image.blend(im.convert('RGB'),first_held(t).convert('RGB'),(t-(a1-0.7))/0.7).convert('RGBA')
        return im
    if name=='items':
        im=first_held(t);items_layer(im,0.3,lt,positions=((215,700),(540,760),(865,700)),rots=(-6,-20,7))
        screen(im,'you need a candle, a pen and one piece of paper.','',230,fa(t,a0,a1));return im
    if name=='breath':
        k=min(1,lt/0.5,(a1-t)/0.5);im=darken(first_held(t),0.45*k);breath(im,max(0,lt-0.3),period=2.6)
        screen(im,'put a hand on your chest and take three slow breaths.','ask yourself where your week felt too small.',230,fa(t,a0,a1));return im
    if name=='light':
        im=clipframe(int((lt+1.0)*CFPS),t=t)
        if lt>3.6: screen(im,'light the candle.','',230,fa(t,a0+3.6,a1));
        return im
    if name=='write':
        im=cf(WR,int(lt*24),t);_m=Image.new('L',(W,H),0);ImageDraw.Draw(_m).rectangle((300,1080,W,H),fill=255);im=Image.composite(im.filter(ImageFilter.GaussianBlur(3.2)),im,_m.filter(ImageFilter.GaussianBlur(60)));screen(im,'write three things you want around freedom.','write them like they\'re already true.',230,fa(t,a0,a1));return im
    if name=='fold':
        im=cf(FO,int((lt+4.0)*24),t)
        screen(im,'read them out loud three times, then fold the paper and tuck it under the candle.','',230,fa(t,a0,a1))
        if t>a1-0.5: im=Image.blend(im.convert('RGB'),flame_loop(0).convert('RGB'),(t-(a1-0.5))/0.5).convert('RGBA')
        return im
    im=flame_loop(t-46.5);big,small=STEPS[name];screen(im,big,small,230 if name!='end' else 760,fa(t,a0,a1) if name!='end' else min(1,lt/0.3));return im
if __name__=='__main__':
    import sys
    if len(sys.argv)>1:
        for tt in sys.argv[1:]: frame(float(tt)).convert('RGB').save(f'/home/claude/nm/p_{tt}.jpg',quality=85)
    else:
        pr=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-f','lavfi','-i','anullsrc=r=44100:cl=stereo','-shortest','-c:v','libx264','-preset','veryfast','-crf','22','-pix_fmt','yuv420p','-c:a','aac','-movflags','+faststart','/home/claude/nm/newmoon-v2raw.mp4'],stdin=subprocess.PIPE)
        for i in range(int(DUR*FPS)): pr.stdin.write(frame(i/FPS).convert('RGB').tobytes())
        pr.stdin.close();pr.wait();print('done',DUR)
