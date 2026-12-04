import os,sys
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0,os.path.join(ROOT,'lib'))
FONTS=os.path.join(ROOT,'fonts')+'/'
import sys,math; 
from vidkit import *
import subprocess
GLF=ImageFont.truetype(FONTS+'DejaVuSans.ttf',260)
CONST={
 'leo':[[(0.80,0.30),(0.72,0.26),(0.64,0.31),(0.62,0.42),(0.60,0.52),(0.63,0.62),(0.34,0.58),(0.13,0.54),(0.30,0.42),(0.62,0.42)]],
 'taurus':[[(0.86,0.22),(0.58,0.45),(0.50,0.50),(0.44,0.56),(0.28,0.66),(0.14,0.74)],[(0.74,0.16),(0.56,0.40),(0.50,0.50)]],
 'scorpio':[[(0.16,0.18),(0.24,0.30),(0.30,0.42)],[(0.24,0.30),(0.36,0.37),(0.42,0.45),(0.47,0.55),(0.52,0.65),(0.60,0.75),(0.72,0.80),(0.82,0.75),(0.85,0.66),(0.79,0.62)]],
 'aquarius':[[(0.14,0.26),(0.30,0.31),(0.42,0.28),(0.55,0.36),(0.50,0.48),(0.61,0.58),(0.71,0.55),(0.79,0.68),(0.66,0.80)],[(0.42,0.28),(0.39,0.41)]]}
GLYPH={'leo':'♌','taurus':'♉','scorpio':'♏','aquarius':'♒'}
def const2(im,lines,prog,a=1.0,box=(80,900,1000,1640)):
    x0,y0,x1,y1=box;L=Image.new('RGBA',(W,H),(0,0,0,0));d=ImageDraw.Draw(L)
    for ln in lines:
        pts=[(x0+x*(x1-x0),y0+y*(y1-y0)) for x,y in ln];polyline_partial(d,pts,prog,GOLD+(int(160*a),),3)
        for p in pts: d.ellipse((p[0]-7,p[1]-7,p[0]+7,p[1]+7),fill=(255,240,205,int(235*a*min(1,prog*3))))
    im.alpha_composite(L.filter(ImageFilter.GaussianBlur(6)));im.alpha_composite(L)
def glyph2(im,ch,a,cx=540,cy=1270):
    L=Image.new('RGBA',(W,H),(0,0,0,0));d=ImageDraw.Draw(L);w=d.textlength(ch,font=GLF)
    d.text((cx-w/2,cy-170),ch,font=GLF,fill=GOLD+(int(255*a),))
    im.alpha_composite(L.filter(ImageFilter.GaussianBlur(16)));im.alpha_composite(L)
def zoomsky(t,z):
    im=sky(t);
    if z!=1.0:
        im=im.resize((int(W*z),int(H*z)),Image.BILINEAR);x=(im.width-W)//2;y=(im.height-H)//2;im=im.crop((x,y,x+W,y+H))
    return im
def loadclip(path):
    pr=subprocess.run(['ffmpeg','-v','error','-i',path,'-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True)
    return np.frombuffer(pr.stdout,np.uint8).reshape(-1,1280,720,3)
def cf(arr,i,t,zoom=1.0,amp=0):
    fr=Image.fromarray(arr[max(0,min(len(arr)-1,i))]);im=fr.resize((int(W*zoom),int(H*zoom)),Image.LANCZOS)
    x=(im.width-W)//2+amp*math.sin(t);y=(im.height-H)//2
    return im.crop((int(x),int(y),int(x)+W,int(y)+H)).convert('RGBA')
SIGNS=[('leo','jupiter is in your sign, so this one is about you.','big plans for yourself slow down, which gives you time to check that you still want them.'),
 ('taurus','jupiter is moving backward through your home and family zone.','a house project or family plan stalls, and an old one comes back to be finished.'),
 ('scorpio','jupiter is moving backward through your work zone.','a work goal slows down, and something you started earlier this year is worth picking back up.'),
 ('aquarius','jupiter is moving backward through your relationship zone.','a partnership you thought was settled gets a second look, at work or at home.')]
OTHERS=[('aries','fun, dating and making things'),('gemini','how you talk, learn and get around'),('cancer','money and what you own'),('virgo','rest and time alone'),('libra','friends and groups'),('sagittarius','travel, school and big beliefs'),('capricorn','shared money, debt and trust'),('pisces','your daily routine and health habits')]
def others_list(im,a,y0=520):
    fb=F(TT7,44);fr=F(TT5,44);L=Image.new('RGBA',im.size,(0,0,0,0));ld=ImageDraw.Draw(L);y=y0
    for s,txt in OTHERS:
        ld.text((110,y),s+':',font=fb,fill=(255,255,255,255),stroke_width=4,stroke_fill=(0,0,0,255))
        w=ld.textlength(s+': ',font=fb);ld.text((110+w,y),txt+'.',font=fr,fill=(255,255,255,255),stroke_width=4,stroke_fill=(0,0,0,255));y+=82
    if a<1: L.putalpha(L.split()[3].point(lambda v:int(v*a)))
    im.alpha_composite(L)
fb_=FR(100,420,100,False,144);fi_=FR(100,380,100,True,144)
_T=text_layer([('the 4 signs that',fb_,CREAM,600),('feel jupiter',fb_,CREAM,712),('retrograde',fi_,BUTTER,824),('the most.',fb_,CREAM,936)])
_d=ImageDraw.Draw(_T);star(_d,200,668,20,BUTTER);star(_d,880,1040,14,BUTTER);star(_d,860,620,10,CREAM)
JTITLE=Image.new('RGBA',(W,H),(0,0,0,0));_sh=Image.new('RGBA',(W,H),(0,0,0,0));_sh.putalpha(_T.split()[3].point(lambda v:v*150//255).filter(ImageFilter.GaussianBlur(9)));JTITLE.alpha_composite(_sh,(0,5));JTITLE.alpha_composite(_T)
