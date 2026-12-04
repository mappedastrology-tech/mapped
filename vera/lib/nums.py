import os,sys
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0,os.path.join(ROOT,'lib'))
FONTS=os.path.join(ROOT,'fonts')+'/'
import sys,math,random; 
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from titles2 import FR,CREAM,BUTTER,text_layer,star,finish,W,H
import galaxy
rnd=random.Random(11)
NUMS=[]
for k in range(70):
    NUMS.append(dict(ch=rnd.choice('0123456789'+'1122337'), x=rnd.uniform(-40,W), y=rnd.uniform(-60,H), s=rnd.choice([40,56,72,96,130,180,240]),
                     ital=rnd.random()<0.5, a=rnd.uniform(0.035,0.075), vx=rnd.uniform(-6,6), vy=rnd.uniform(-10,-3), rot=rnd.uniform(-18,18)))
_fc={}
def font(s,it):
    k=(s,it)
    if k not in _fc: _fc[k]=FR(s,350,100,it,144)
    return _fc[k]
_g={}
def glyph(i,n):
    if i not in _g:
        f=font(n['s'],n['ital']);g=Image.new('RGBA',(int(n['s']*1.2),int(n['s']*1.5)),(0,0,0,0))
        ImageDraw.Draw(g).text((n['s']*0.1,0),n['ch'],font=f,fill=CREAM+(int(255*n['a']),))
        _g[i]=g.rotate(n['rot'],expand=True,resample=Image.BICUBIC).filter(ImageFilter.GaussianBlur(0.6))
    return _g[i]
def numbers_layer(t):
    L=Image.new('RGBA',(W,H),(0,0,0,0))
    for i,n in enumerate(NUMS):
        g=glyph(i,n)
        x=(n['x']+n['vx']*t)%(W+80)-40;y=(n['y']+n['vy']*t)%(H+120)-60
        L.alpha_composite(g,(int(x),int(y)))
    return L
def base(t):
    im=Image.fromarray(np.asarray(galaxy.render(t,36))).convert('RGBA');im.alpha_composite(numbers_layer(t));return im
if __name__=='__main__':
    fb=FR(118,420,100,False,144);fi=FR(118,380,100,True,144)
    im=base(1.2)
    L=text_layer([('how to',fb,CREAM,600),('calculate your',fb,CREAM,722),('personal year',fb,CREAM,844),('number',fb,CREAM,966),('for 2027',fi,BUTTER,1088)])
    d=ImageDraw.Draw(L);star(d,300,1150,22,BUTTER);star(d,800,640,16,BUTTER);star(d,840,1180,11,CREAM)
    a=finish(im,L).convert('RGB')
    # a later screen: small serif title on top + body in serif
    im2=base(8.0);ft=FR(50,480,100,False,72);fi2=FR(50,420,100,True,72)
    fbig=FR(84,450,100,False,144);fsm=FR(54,380,100,False,72)
    L2=text_layer([('how to calculate your personal year',ft,CREAM,250),('number for 2027',fi2,BUTTER,312),
                   ('add the digits of',fbig,CREAM,820),('your birth month.',fbig,CREAM,912),('december is 12, so 1 + 2 = 3.',fsm,BUTTER,1040)])
    b=finish(im2,L2).convert('RGB')
    o=Image.new('RGB',(1100,980),(240,236,228))
    o.paste(a.resize((540,960)),(5,10));o.paste(b.resize((540,960)),(555,10));o.save('/home/claude/vid/mock/opt1-numbers.jpg',quality=90)
