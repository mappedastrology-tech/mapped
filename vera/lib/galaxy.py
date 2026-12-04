import os,sys
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0,os.path.join(ROOT,'lib'))
FONTS=os.path.join(ROOT,'fonts')+'/'
import numpy as np, math
from PIL import Image, ImageFilter
W,H=1080,1920; w,h=540,960
rng=np.random.default_rng(3)
N=140000
arms=2
r=rng.gamma(2.0,0.18,N); r=np.clip(r,0.01,1.6)
arm=rng.integers(0,arms,N)
theta=arm*(2*np.pi/arms)+3.4*np.log(r+0.05)+rng.normal(0,1,N)*(0.17+2.5*np.exp(-r/0.09))
core=rng.random(N)<0.12
r[core]=np.abs(rng.normal(0,0.09,core.sum()))+np.abs(rng.normal(0,0.04,core.sum())); theta[core]=rng.random(core.sum())*2*np.pi
z=rng.normal(0,0.03,N)*(1+ (r<0.2)*2)
x0=r*np.cos(theta); y0=r*np.sin(theta)
# colors: core warm gold, arms pale blue/violet, some pink nebula knots
c=np.zeros((N,3))
warm=np.array([1.0,0.82,0.55]); cool=np.array([0.62,0.7,1.0]); pink=np.array([0.95,0.55,0.8])
mix=np.clip(r/0.7,0,1)[:,None]
c=warm*(1-mix)+cool*mix
knots=rng.random(N)<0.04; c[knots]=pink
bright=rng.gamma(1.2,0.6,N)*(0.5+0.5*np.exp(-r*2.5))*0.32
Nd=9000
rd=rng.gamma(2.2,0.22,Nd);ad=rng.integers(0,arms,Nd);td=ad*(2*np.pi/arms)+3.4*np.log(rd+0.05)+0.35+rng.normal(0,0.22,Nd)
xd=rd*np.cos(td);yd=rd*np.sin(td);cd=np.where((rng.random(Nd)<0.5)[:,None],np.array([0.55,0.25,0.75]),np.array([0.15,0.45,0.7]))
# background stars (3 depth layers)
BS=[]
for depth,n in ((0.35,2600),(0.65,1200),(1.0,420)):
    BS.append((depth,rng.random((n,2))*np.array([w*2.2,h*2.2]),rng.gamma(1.5,0.5,n)))
def render(t,dur):
    ang=t*0.11; tilt=1.05+0.18*math.sin(t*0.09)
    ca,sa=math.cos(ang),math.sin(ang)
    x=x0*ca-y0*sa; y=x0*sa+y0*ca
    yp=y*math.cos(tilt)-z*math.sin(tilt)
    scale=560*(1.0+0.35*(t/dur)); cx=w*0.5+70*math.sin(t*0.07); cy=h*0.47+70*math.cos(t*0.06)
    # slight camera roll
    roll=0.25+0.08*math.sin(t*0.05); cr,sr=math.cos(roll),math.sin(roll)
    X=(x*cr-yp*sr)*scale+cx; Y=(x*sr+yp*cr)*scale+cy
    ok=(X>=0)&(X<w-1)&(Y>=0)&(Y<h-1)
    idx=(Y[ok].astype(int)*w+X[ok].astype(int))
    img=np.zeros((h*w,3))
    for k in range(3): img[:,k]=np.bincount(idx,weights=bright[ok]*c[ok,k],minlength=h*w)
    img=img.reshape(h,w,3)
    glow=np.asarray(Image.fromarray(np.clip(img*40,0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(9))).astype(float)/255
    glow2=np.asarray(Image.fromarray(np.clip(img*14,0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(28))).astype(float)/255
    xdd=xd*ca-yd*sa;ydd=xd*sa+yd*ca;ydp=ydd*math.cos(tilt)
    XD=(xdd*cr-ydp*sr)*scale+cx;YD=(xdd*sr+ydp*cr)*scale+cy;okd=(XD>=0)&(XD<w-1)&(YD>=0)&(YD<h-1)
    dimg=np.zeros((h*w,3));idd=YD[okd].astype(int)*w+XD[okd].astype(int)
    for k in range(3): dimg[:,k]=np.bincount(idd,weights=cd[okd,k],minlength=h*w)
    dust=np.asarray(Image.fromarray(np.clip(dimg.reshape(h,w,3)*90,0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(22))).astype(float)/255
    lin=img*0.9+glow*0.45+glow2*0.6+dust*0.55
    # background stars with parallax drift
    bg=np.zeros((h,w,3))
    for depth,pos,b in BS:
        P=(pos+np.array([t*6*depth,t*14*depth]))%np.array([w*2.2,h*2.2])-np.array([w*0.6,h*0.6])
        m=(P[:,0]>=0)&(P[:,0]<w)&(P[:,1]>=0)&(P[:,1]<h)
        tw=0.7+0.3*np.sin(t*3+pos[m,0])
        bg[P[m,1].astype(int),P[m,0].astype(int)]+= (b[m]*tw*depth)[:,None]*np.array([0.9,0.92,1.0])
    lin=lin+bg*1.4
    out=1-np.exp(-lin*1.15)
    base=np.array([0.05,0.04,0.08])
    out=base+out*(1-base)
    small=Image.fromarray(np.clip(out*255,0,255).astype('uint8'))
    return small.resize((W,H),Image.BICUBIC)
if __name__=='__main__':
    for t in (0,10,25):
        render(t,30).save(f'/home/claude/vid/g{t}.jpg',quality=85)
