import sys, math, os, subprocess
from PIL import Image, ImageDraw, ImageFilter
D='/home/claude/solstice2/cards'; OUT=sys.argv[1]
W,H=1080,1920; CW,CH=300,514; GAP=40; Y0=900
xs=[(W-(3*CW+2*GAP))//2 + i*(CW+GAP) for i in range(3)]
def load(n):
    im=Image.open(f'{D}/{n}.png').convert('RGBA').resize((CW,CH),Image.LANCZOS)
    m=Image.new('L',(CW,CH),0); ImageDraw.Draw(m).rounded_rectangle([0,0,CW-1,CH-1],radius=16,fill=255)
    im.putalpha(m); return im
back=load('backside'); faces=[load('major-9'),load('major-17'),load('major-19')]
def shadow(w,h):
    s=Image.new('RGBA',(w+60,h+60),(0,0,0,0)); ImageDraw.Draw(s).rounded_rectangle([30,38,30+w,38+h],radius=18,fill=(0,0,0,140))
    return s.filter(ImageFilter.GaussianBlur(12))
FPS=30; DUR=float(sys.argv[3]) if len(sys.argv)>3 else 5.0; T0,T1=0.5,1.1
def card_img(i,t,flipidx):
    if i<flipidx: return faces[i],1.0,1.0
    if i>flipidx: return back,1.0,1.0
    if t<=T0: return back,1.0,1.0
    if t>=T1: return faces[i],1.0,1.0
    p=(t-T0)/(T1-T0); p=0.5-0.5*math.cos(math.pi*p)
    ang=p*math.pi; sx=abs(math.cos(ang)); lift=1+0.06*math.sin(ang)
    return (back if ang<math.pi/2 else faces[i]), max(sx,0.02), lift
def frame(t,flipidx):
    f=Image.new('RGBA',(W,H),(0,0,0,0))
    for i in range(3):
        im,sx,lift=card_img(i,t,flipidx)
        w=max(2,int(CW*sx*lift)); h=int(CH*lift)
        im2=im.resize((w,h),Image.LANCZOS)
        cx=xs[i]+CW//2; cy=Y0+CH//2
        sh=shadow(w,h); f.alpha_composite(sh,(cx-w//2-30,cy-h//2-30+int(8*(lift-1)/0.06)))
        f.alpha_composite(im2,(cx-w//2,cy-h//2))
    return f
flipidx=int(sys.argv[2])
if flipidx<0:
    frame(0,3 if flipidx==-2 else -1).save(OUT); sys.exit()
os.makedirs('/tmp/flipfr',exist_ok=True)
for fn in os.listdir('/tmp/flipfr'): os.remove('/tmp/flipfr/'+fn)
n=int(DUR*FPS)
for k in range(n): frame(k/FPS,flipidx).save(f'/tmp/flipfr/{k:04d}.png')
subprocess.run(['ffmpeg','-loglevel','error','-y','-framerate',str(FPS),'-i','/tmp/flipfr/%04d.png','-c:v','libvpx-vp9','-pix_fmt','yuva420p','-b:v','2M','-auto-alt-ref','0',OUT],check=True)
