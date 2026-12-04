import os,sys
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0,os.path.join(ROOT,'lib'))
FONTS=os.path.join(ROOT,'fonts')+'/'
import numpy as np, math
from PIL import Image, ImageDraw, ImageFilter
W,H=1080,1920
STARS={
'leo':{'Reg':(10.14,11.97,1.35,'b'),'eta':(10.12,16.76,3.5,'w'),'Alg':(10.33,19.84,2.0,'y'),'zet':(10.28,23.42,3.4,'w'),'mu':(9.88,26.0,3.9,'o'),'eps':(9.76,23.77,3.0,'y'),'Zos':(11.24,20.52,2.6,'w'),'Che':(11.24,15.43,3.3,'w'),'Den':(11.82,14.57,2.1,'w')},
'taurus':{'Ald':(4.60,16.51,0.85,'o'),'Eln':(5.44,28.61,1.65,'b'),'zet':(5.63,21.14,3.0,'b'),'th':(4.48,15.87,3.4,'w'),'gam':(4.33,15.63,3.65,'y'),'del':(4.38,17.54,3.8,'y'),'eps':(4.48,19.18,3.5,'y'),'lam':(4.01,12.49,3.4,'b'),
  'p1':(3.79,24.10,2.9,'b'),'p2':(3.82,24.05,3.6,'b'),'p3':(3.76,24.11,3.7,'b'),'p4':(3.75,24.37,3.9,'b'),'p5':(3.77,23.95,4.2,'b'),'p6':(3.75,24.47,4.3,'b'),'p7':(3.82,24.21,5.0,'b')},
'scorpio':{'bet':(16.09,-19.8,2.6,'b'),'del':(16.0,-22.62,2.3,'b'),'pi':(15.98,-26.11,2.9,'b'),'sig':(16.35,-25.59,2.9,'b'),'Ant':(16.49,-26.43,1.0,'r'),'tau':(16.6,-28.22,2.8,'b'),'eps':(16.84,-34.29,2.3,'o'),'mu':(16.86,-38.05,3.0,'b'),'zet':(16.91,-42.36,3.6,'o'),'eta':(17.2,-43.24,3.3,'w'),'th':(17.62,-43.0,1.9,'y'),'iot':(17.79,-40.13,3.0,'y'),'kap':(17.71,-39.03,2.4,'b'),'lam':(17.56,-37.1,1.6,'b'),'ups':(17.51,-37.3,2.7,'b')},
'aquarius':{'eps':(20.79,-9.5,3.8,'w'),'bet':(21.53,-5.57,2.9,'y'),'alp':(22.1,-0.32,3.0,'y'),'gam':(22.36,-1.39,3.8,'w'),'zet':(22.48,-0.02,3.6,'w'),'eta':(22.59,-0.12,4.0,'b'),'pi':(22.42,1.38,4.6,'b'),'th':(22.28,-7.78,4.2,'y'),'lam':(22.88,-7.58,3.7,'r'),'tau':(22.83,-13.59,4.0,'o'),'del':(22.91,-15.82,3.3,'w'),'88':(23.16,-21.17,3.7,'o'),'98':(23.38,-20.1,4.0,'o')}}
LINES={'leo':[['Reg','eta','Alg','zet','mu','eps'],['Alg','Zos','Den','Che','Reg'],['Zos','Che']],
'taurus':[['zet','Ald','th','gam','del','eps','Eln'],['gam','lam']],
'scorpio':[['bet','del','pi'],['del','sig','Ant','tau','eps','mu','zet','eta','th','iot','kap','lam','ups']],
'aquarius':[['eps','bet','alp','gam','zet','eta'],['zet','pi'],['alp','th','lam','tau','del','88'],['lam','98']]}

STARS.update({
'aries':{'Ham':(2.12,23.46,2.0,'o'),'She':(1.91,20.81,2.6,'w'),'Mes':(1.89,19.29,3.9,'w'),'41':(2.83,27.26,3.6,'b')},
'gemini':{'Cas':(7.58,31.89,1.6,'w'),'Pol':(7.76,28.03,1.15,'o'),'Alh':(6.63,16.4,1.9,'w'),'eps':(6.73,25.13,3.0,'y'),'mu':(6.38,22.51,2.9,'r'),'eta':(6.25,22.51,3.3,'r'),'del':(7.34,21.98,3.5,'w'),'zet':(7.07,20.57,3.8,'y'),'kap':(7.74,24.4,3.6,'y'),'th':(6.88,33.96,3.6,'w'),'tau':(7.19,30.25,4.4,'o')},
'cancer':{'alp':(8.97,11.86,4.25,'w'),'bet':(8.28,9.19,3.5,'o'),'del':(8.74,18.15,3.9,'o'),'gam':(8.72,21.47,4.7,'w'),'iot':(8.78,28.76,4.0,'y')},
'virgo':{'Spi':(13.42,-11.16,1.0,'b'),'gam':(12.69,-1.45,2.7,'w'),'eps':(13.04,10.96,2.8,'y'),'del':(12.93,3.4,3.4,'r'),'zet':(13.58,-0.6,3.4,'w'),'bet':(11.84,1.76,3.6,'y'),'eta':(12.33,-0.67,3.9,'w'),'109':(14.77,1.89,3.7,'w'),'mu':(14.72,-5.66,3.9,'w'),'iot':(14.27,-6.0,4.1,'y')},
'libra':{'bet':(15.28,-9.38,2.6,'b'),'alp':(14.85,-16.04,2.75,'w'),'sig':(15.07,-25.28,3.3,'r'),'gam':(15.59,-14.79,3.9,'o'),'ups':(15.62,-28.14,3.6,'o'),'tau':(15.64,-29.78,3.7,'b')},
'sagittarius':{'eps':(18.40,-34.38,1.85,'b'),'sig':(18.92,-26.3,2.05,'b'),'zet':(19.04,-29.88,2.6,'w'),'del':(18.35,-29.83,2.7,'o'),'lam':(18.47,-25.42,2.8,'o'),'gam':(18.10,-30.42,3.0,'o'),'phi':(18.76,-26.99,3.2,'b'),'tau':(19.12,-27.67,3.3,'o'),'eta':(18.29,-36.76,3.1,'r')},
'capricorn':{'del':(21.78,-16.13,2.85,'w'),'bet':(20.35,-14.78,3.05,'y'),'alp':(20.30,-12.54,3.6,'y'),'gam':(21.67,-16.66,3.7,'w'),'zet':(21.44,-22.41,3.7,'y'),'th':(21.10,-17.23,4.1,'w'),'ome':(20.86,-26.92,4.1,'r'),'psi':(20.77,-25.27,4.1,'w')},
'pisces':{'eta':(1.52,15.35,3.6,'y'),'gam':(23.29,3.28,3.7,'y'),'alp':(2.03,2.76,3.8,'w'),'ome':(23.99,6.86,4.0,'w'),'iot':(23.67,5.63,4.1,'w'),'th':(23.47,6.38,4.3,'o'),'kap':(23.45,1.26,4.9,'w'),'lam':(23.7,1.78,4.5,'w'),'omi':(1.76,9.16,4.3,'y'),'eps':(1.05,7.89,4.3,'y'),'del':(0.81,7.59,4.4,'o'),'nu':(1.69,5.49,4.4,'o'),'tau':(1.19,30.09,4.5,'o'),'ups':(1.32,27.26,4.8,'w'),'phi':(1.23,24.58,4.6,'o')}})
LINES.update({'aries':[['41','Ham','She','Mes']],
'gemini':[['Cas','tau','eps','mu','eta'],['tau','th'],['Pol','kap'],['Pol','del','zet','Alh'],['Cas','Pol']],
'cancer':[['bet','del','gam','iot'],['del','alp']],
'virgo':[['bet','eta','gam','del','eps'],['gam','Spi'],['del','zet','109'],['zet','iot','mu']],
'libra':[['alp','bet','gam','alp'],['alp','sig'],['gam','ups','tau']],
'sagittarius':[['gam','del','eps','zet','phi','lam','del'],['phi','sig','tau','zet'],['eps','eta']],
'capricorn':[['alp','bet','psi','ome','zet','del','gam','th','alp']],
'pisces':[['gam','th','iot','lam','kap','gam'],['iot','ome','del','eps','nu','alp','omi','eta','phi','ups','tau']]})
COL={'b':(200,220,255),'w':(255,252,245),'y':(255,240,205),'o':(255,200,140),'r':(255,150,100)}
def project(sign,box=(110,860,970,1700)):
    st=STARS[sign];ra=np.array([v[0] for v in st.values()]);ra=np.where(ra>12,ra-24,ra) if np.ptp(ra)>12 else ra;de=np.array([v[1] for v in st.values()])
    d0=np.radians(de.mean());x=-(ra-ra.mean())*15*math.cos(d0);y=-(de-de.mean())
    x0,y0,x1,y1=box;s=min((x1-x0)/(np.ptp(x)+1e-6),(y1-y0)/(np.ptp(y)+1e-6))*0.92
    cx,cy=(x0+x1)/2,(y0+y1)/2
    return {k:(cx+(xi-(x.max()+x.min())/2)*s,cy+(yi-(y.max()+y.min())/2)*s) for k,xi,yi in zip(st,x,y)}
def realconst(im,sign,lt,zoom=1.0,box=(110,860,970,1700)):
    P=project(sign,box);c=(W/2,(box[1]+box[3])/2)
    P={k:(c[0]+(x-c[0])*zoom,c[1]+(y-c[1])*zoom) for k,(x,y) in P.items()}
    sa=min(1,max(0,lt/0.6));la=min(1,max(0,(lt-0.9)/1.2))
    L=Image.new('RGBA',(W,H),(0,0,0,0));d=ImageDraw.Draw(L)
    if la>0:
        for ln in LINES[sign]:
            for a,b in zip(ln,ln[1:]): d.line([P[a],P[b]],fill=(220,225,255,int(70*la)),width=2)
    G=Image.new('RGBA',(W,H),(0,0,0,0));g=ImageDraw.Draw(G);C=Image.new('RGBA',(W,H),(0,0,0,0));cd=ImageDraw.Draw(C)
    mn=min(v[2] for v in STARS[sign].values());sh=max(0,mn-1.4)
    for k,(ra,de,m,ct) in STARS[sign].items():
        m=m-sh;x,y=P[k];b=10**(-0.4*(m-1.0));col=COL[ct]
        tw=0.85+0.15*math.sin(lt*3+x*0.05)
        r=max(2.2,7.5*b**0.35);hr=r*5
        g.ellipse((x-hr,y-hr,x+hr,y+hr),fill=col+(int(min(150,170*b**0.5)*sa*tw),))
        cd.ellipse((x-r,y-r,x+r,y+r),fill=col+(int(255*sa),))
        if m<2.2:
            sl=r*7; cd.line([(x-sl,y),(x+sl,y)],fill=col+(int(90*sa*tw),),width=1); cd.line([(x,y-sl),(x,y+sl)],fill=col+(int(90*sa*tw),),width=1)
    im.alpha_composite(G.filter(ImageFilter.GaussianBlur(14)))
    im.alpha_composite(L)
    im.alpha_composite(C.filter(ImageFilter.GaussianBlur(1.6)))
    im.alpha_composite(C.filter(ImageFilter.GaussianBlur(0.6)))
