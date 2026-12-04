import os,sys
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0,os.path.join(ROOT,'lib'))
FONTS=os.path.join(ROOT,'fonts')+'/'
import sys,math; 
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import galaxy
W,H=1080,1920;O=FONTS
CREAM=(246,236,212);BUTTER=(247,233,168);PINK=(246,196,214)
def FR(sz,wt=400,soft=100,ital=False,opsz=72):
    f=ImageFont.truetype(O+('Fraunces-Italic[SOFT,WONK,opsz,wght].ttf' if ital else 'Fraunces[SOFT,WONK,opsz,wght].ttf'),sz)
    ax={a['name']:a for a in f.get_variation_axes()}
    vals=[];
    for a in f.get_variation_axes():
        n=a['name'];n=n.decode() if isinstance(n,bytes) else n
        vals.append({'Softness':soft,'Wonky':0,'Optical size':opsz,'Optical Size':opsz,'Weight':wt}.get(n,a['default']))
    f.set_variation_by_axes(vals);return f
YS=lambda s:ImageFont.truetype(O+'YoungSerif-Regular.ttf',s)
SCR=lambda s:ImageFont.truetype(FONTS+'le-jour-script.ttf',s)
def bg(): return Image.fromarray(np.asarray(galaxy.render(1.2,36))).convert('RGBA')
def soft_shadow(im,layer,blur=10,op=150):
    a=layer.split()[3].point(lambda v:v*op//255);sh=Image.new('RGBA',im.size,(0,0,0,0));sh.putalpha(a.filter(ImageFilter.GaussianBlur(blur)))
    im.alpha_composite(sh,(0,4)) if False else im.alpha_composite(Image.composite(sh,sh,sh)) ;im.alpha_composite(layer)
def text_layer(lines):
    L=Image.new('RGBA',(W,H),(0,0,0,0));d=ImageDraw.Draw(L)
    for (txt,f,col,y) in lines:
        w=d.textlength(txt,font=f);d.text(((W-w)/2,y),txt,font=f,fill=col+(255,))
    return L
def star(d,cx,cy,r,col):
    pts=[]
    for k in range(8):
        ang=math.pi/4*k-math.pi/2;rr=r if k%2==0 else r*0.28
        pts.append((cx+rr*math.cos(ang),cy+rr*math.sin(ang)))
    d.polygon(pts,fill=col+(255,))
def arc_line(L,txt,f,col,cy_text,radius,up=True):
    d=ImageDraw.Draw(L);total=d.textlength(txt,font=f);ang_total=total/radius
    a=-ang_total/2;cx=W/2;cyc=cy_text+radius
    for ch in txt:
        cw=d.textlength(ch,font=f);mid=a+(cw/2)/radius
        g=Image.new('RGBA',(int(cw)+40,f.size*2),(0,0,0,0));ImageDraw.Draw(g).text((20,0),ch,font=f,fill=col+(255,))
        g=g.rotate(-math.degrees(mid),expand=True,resample=Image.BICUBIC)
        x=cx+radius*math.sin(mid);y=cyc-radius*math.cos(mid)
        L.alpha_composite(g,(int(x-g.width/2),int(y-g.height/2+f.size*0.35)))
        a+=cw/radius
def finish(im,L):
    sh=Image.new('RGBA',im.size,(0,0,0,0));sh.putalpha(L.split()[3].point(lambda v:v*150//255).filter(ImageFilter.GaussianBlur(9)))
    sh2=Image.new('RGBA',im.size,(0,0,0,0));sh2.paste(sh,(0,5));im.alpha_composite(sh2);im.alpha_composite(L);return im
def A():  # soft serif stack, like "autumn in my life"
    im=bg();fb=FR(118,420,100,False,144);fi=FR(118,380,100,True,144)
    L=text_layer([('how to',fb,CREAM,600),('calculate your',fb,CREAM,722),('personal year',fb,CREAM,844),('number',fb,CREAM,966),('for 2027',fi,BUTTER,1088)])
    d=ImageDraw.Draw(L);star(d,300,1150,22,BUTTER);star(d,800,640,16,BUTTER);star(d,840,1180,11,CREAM)
    return finish(im,L)
def B():  # arched butter serif, like "so i'm patient"
    im=bg();L=Image.new('RGBA',(W,H),(0,0,0,0))
    arc_line(L,"how to calculate your",YS(64),BUTTER,700,900)
    arc_line(L,"personal year number",YS(84),BUTTER,800,800)
    arc_line(L,"for 2027",YS(110),BUTTER,925,700)
    return finish(im,L)
def C():  # script hero with sparkles, like "Digital journal" / "kinda chic"
    im=bg();fs=FR(60,500,100,False,48)
    L=text_layer([('how to calculate your',fs,CREAM,650)])
    d=ImageDraw.Draw(L);f2=SCR(210);t='personal year'
    while d.textlength(t,font=f2)>960: f2=SCR(f2.size-8)
    w=d.textlength(t,font=f2);d.text(((W-w)/2,720),t,font=f2,fill=BUTTER+(255,))
    f3=FR(76,600,100,True,72);t3='number for 2027';w3=d.textlength(t3,font=f3);d.text(((W-w3)/2,740+f2.size*0.95),t3,font=f3,fill=CREAM+(255,))
    star(d,180,690,26,PINK);star(d,900,700,18,BUTTER);star(d,860,1060,30,PINK);star(d,230,1090,14,CREAM)
    return finish(im,L)
