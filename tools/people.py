import sys, struct, numpy as np
from skimage.measure import marching_cubes
A=np.array
def col(h): h=h.lstrip('#'); return A([int(h[i:i+2],16) for i in (0,2,4)],float)/255
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b+(a-b)*h-k*h*(1-h)
def smax(a,b,k): return -smin(-a,-b,k)
def cap(p,a,b,r0,r1=None):
    a=A(a,float);b=A(b,float);r1=r0 if r1 is None else r1
    d=b-a;t=np.clip(((p-a)@d)/(d@d),0,1); return np.linalg.norm(p-a-t[...,None]*d,axis=-1)-(r0+(r1-r0)*t)
def ell(p,c,r): q=(p-A(c,float))/A(r,float); k=np.linalg.norm(q,axis=-1); g=np.linalg.norm(q/A(r,float),axis=-1)+1e-9; return k*(k-1)/g
def rbox(p,c,h,r): q=np.abs(p-A(c,float))-(A(h,float)-r); return np.linalg.norm(np.maximum(q,0),axis=-1)+np.minimum(q.max(-1),0)-r
def n3(p,f,s=0):
    q=p*f; return (np.sin(q[...,0]*1.7+q[...,1]*2.3+s)+np.sin(q[...,1]*1.9-q[...,2]*2.1+s*1.7+1.3)+np.sin(q[...,2]*2.2+q[...,0]*1.6-q[...,1]*.7+s*2.3))/3
def mx(p): q=p.copy(); q[...,0]=np.abs(q[...,0]); return q
G={}
def setup(**k):
    global SH,ELB,WR,TA,TB,HEM,AR
    G.clear();G.update(dict(f=0,k=1.,hd=1.,hair='short',hairc='#2b211c',skin='#e9b998',top='knit',topc='#5d7ca3',bot='pants',botc='#3a3d45',shoec='#eceae5',acc='#3f6390',bag=None,bagc='#c9a16b',glasses=0,hat=None,hatc='#333a46',lip='#c8776b',brow=None,in_='#f3f1ec',pat=None));G.update(k)
    f=G['f'];SH=A([.164-.016*f,1.352-.002*f,-.008]);ELB=SH+U*.27;WR=ELB+U*.245+A([0,0,.012]);AR=1-.12*f
    if f: TA=A([.180,.178,.172,.146,.148,.160,.150,.118,.070,.065]);TB=A([.130,.130,.124,.104,.108,.116,.104,.084,.064,.056])
    else: TA=A([.178,.178,.174,.166,.166,.174,.164,.128,.075,.07]);TB=A([.126,.128,.126,.116,.118,.122,.114,.090,.068,.06])
    HEM={'coat':.50,'puffer':.84,'tee':.865,'shirt':.885,'jacket':.875}.get(G['top'],.862)
# 관절
HIP=A([.088,.89,-.004]);KNE=A([.088,.49,.004]);ANK=A([.088,.095,-.016])
ang=np.radians(22);U=A([np.sin(ang),-np.cos(ang),0.])
# 몸통
TY=A([.80,.86,.90,1.0,1.12,1.25,1.34,1.40,1.45,1.5])
def torso(p):
    y=p[...,1]+.006*G['f'];a=np.interp(y,TY,TA);b=np.interp(y,TY,TB);z=p[...,2]+.008+.01*ss(1.1,1.35,y)
    return (np.sqrt((p[...,0]/a)**2+(z/b)**2)-1)*np.minimum(a,b)*.95
def arm(p,e=0.): q=mx(p); return smin(cap(q,SH,ELB,.057*AR+e,.049*AR+e),cap(q,ELB,WR,.049*AR+e,.039*AR+e),.02)
def armskin(p):
    q=mx(p);return smin(cap(q,SH,ELB,.049*AR,.038*AR),cap(q,ELB,WR,.039*AR,.026*AR),.02)
def folds(p):
    q=mx(p);d=n3(p,16)*.0035
    e=np.linalg.norm(q-ELB,axis=-1);t=(q-SH)@U
    d=d+np.sin(t*115+n3(p,20,3)*2.5)*.0032*np.exp(-(e/.085)**2)
    d=d+np.sin(((q-A([.17,1.28,0]))@A([.6,.8,.15]))*90+n3(p,15,5)*2)*.003*np.exp(-(np.linalg.norm(q-A([.16,1.27,.02]),axis=-1)/.09)**2)
    d=d+np.sin(p[...,1]*70+n3(p,11,7)*3)*.0038*ss(1.14,.95,p[...,1])*ss(.2,.165,q[...,0])
    return d
def legs0(p):
    q=mx(p);return smin(smin(cap(q,HIP,KNE,.086,.066),cap(q,KNE,ANK,.066,.063),.03),smin(ell(p,(0,.925,-.006),(.158,.105,.112)),ell(q,(.065,.885,-.052),(.078,.08,.07)),.04),.035)
def hoodie(p):
    q=mx(p);y=p[...,1];x=p[...,0];z=p[...,2];top=G['top'];th={'puffer':.018,'coat':.010,'jacket':.007}.get(top,0.)
    d=smin(torso(p)-th,arm(p,th*.8),.045)
    if G['f'] : d=smin(d,ell(q,(.068,1.222,.074),(.066,.060,.045))-th*.6,.035)
    if top=='hoodie':
        d=smin(d,smin(ell(p,(0,1.405,-.088),(.118,.062,.058)),ell(p,(0,1.345,-.118),(.078,.085,.035)),.04),.022)
    rr=np.sqrt((x/1.12)**2+((z+.012))**2);yc=1.437-.32*np.clip(z,-.02,.1)
    cr=dict(hoodie=(.077,.0175,.62),puffer=(.074,.020,.42),coat=(.074,.013,.55),jacket=(.070,.013,.50),shirt=(.063,.009,.50),knit=(.066,.010,.8),tee=(.064,.0065,.9)).get(top,(.066,.010,.8))
    d=smin(d,np.sqrt((rr-cr[0])**2+((y-yc+(.012 if top in('tee','knit') else 0))*cr[2])**2)-cr[1],.02)
    d=smax(d,y-(yc+dict(tee=-.010,knit=.002,shirt=.016,jacket=.022,puffer=.034,coat=.018).get(top,.018)),.006)
    if top=='coat':
        w=np.interp(y,[.45,.95],[.212,.178]);b=np.interp(y,[.45,.95],[.158,.136]);sk=(np.sqrt((x/w)**2+((z+.008)/b)**2)-1)*b;d=smin(d,smax(sk,y-1.02,.02),.03)
    else: d=smin(d,smax(smax(legs0(p)-.013-th,y-1.0,.01),HEM-y,.008),.02)
    if G['bot'] in('skirt','long') and top!='coat': d=smin(d,smax(skirt(p,0)-.010,np.maximum(HEM-y,y-.99),.008),.02)
    tw=(q-WR)@U;sl=-.30 if top=='tee' else .0
    if top in('hoodie','knit','jacket'):
        rib=ss(HEM+.033,HEM+.023,y)*ss(.21,.19,q[...,0]);cuff=ss(-.05,-.04,tw)*ss(.2,.25,q[...,0])
        d=d+folds(p)*(1-np.clip(rib+cuff,0,1))+.006*rib+.005*cuff+rib*np.sin(np.arctan2(x,z)*90)*.0012
    elif top=='puffer':
        t2=(q-SH)@U;isarm=ss(-.02,.03,torso(p)-arm(p))*ss(.1,.17,q[...,0]);qu=np.abs(np.sin((y-HEM)*np.pi/.062))*(1-isarm)+np.abs(np.sin(t2*np.pi/.058))*isarm;d=d+.010-.013*np.sqrt(qu)+n3(p,22)*.0018
    else: d=d+folds(p)*.9
    if top=='hoodie':
        pm=np.maximum(np.maximum(np.abs(y-.985)-.062,q[...,0]+.45*(y-.985)-.112),.03-z);d=d-.0075*ss(.004,-.010,pm)
    if top in('coat','shirt','jacket','puffer'): d=d+.0035*np.exp(-((x-.012)/.0035)**2)*(z>0)*ss(1.46,1.42,y)
    if top in('coat','blazer') or top=='jacket' and G['pat']=='blazer':
        lp=np.maximum(np.abs(q[...,0]-.016-.30*(y-1.18))-.030*ss(1.16,1.26,y)-.004,np.maximum(1.17-y,y-1.43));d=d-.0055*ss(.004,-.004,lp)*(z>.0)
    d=smax(d,HEM-y,.008);d=smax(d,np.where(q[...,0]>.17,tw-.002-sl,-1),.006)
    neck=cap(p,(0,1.37,-.012),(0,1.6,-.004),.049-.004*G['f']);return smax(d,-neck,.004)
def skirt(p,fl=1):
    y=p[...,1];b={'long':.30,'skirt':.52}.get(G['bot'],.5);t=np.clip((.98-y)/(.98-b),0,1);w=.168+t*(.062 if G['bot']=='skirt' else .050);dz=.118+t*(.070 if G['bot']=='skirt' else .060)
    a=np.arctan2(p[...,0]/w,(p[...,2]+.008)/dz);d=(np.sqrt((p[...,0]/w)**2+((p[...,2]+.008)/dz)**2)-1)*dz
    return d+fl*np.sin(a*18+.6*np.sin(y*9))*.0075*t
def skirtM(p): y=p[...,1];b={'long':.30}.get(G['bot'],.52);return smax(smax(skirt(p),b-y,.005),y-min(1.0,HEM+.035),.005)
def legskin(p):
    q=mx(p);return smin(smin(cap(q,HIP,KNE,.074,.046),cap(q,KNE,ANK,.047,.030),.02),ell(q,(.088,.36,-.020),(.044,.115,.046)),.02)
def pants(p):
    q=mx(p);y=p[...,1];w={'slim':(.082,.055,.046),'wide':(.092,.083,.088),'shorts':(.092,.082,.08)}.get(G['bot'],(.086,.066,.063))
    L=smin(cap(q,HIP,KNE,w[0],w[1]),cap(q,KNE,ANK,w[1],w[2]),.03)
    pel=smin(ell(p,(0,.925,-.006),(.158,.105,.112)),ell(q,(.065,.885,-.052),(.078,.08,.07)),.04);d=smin(L,pel,.035)
    kn=np.linalg.norm(q-KNE,axis=-1);m=.45 if G['bot']=='slim' else 1.
    d=d+m*(n3(p,15,9)*.003+np.sin(y*95+n3(p,14,2)*3)*.003*np.exp(-(kn/.1)**2)+np.sin(y*120+n3(p,18,4)*3)*.0042*ss(.2,.1,y))
    d=d+m*np.sin((q[...,1]*.8+q[...,0]*.7-p[...,2]*.5)*85+n3(p,12,6)*2)*.003*np.exp(-(np.linalg.norm(q-A([.06,.84,.06]),axis=-1)/.08)**2)
    return smax(smax(d,(.50 if G['bot']=='shorts' else .062)-y,.006),y-(HEM+(.14 if G['top']=='coat' else .045)),.005)
def shoe(p):
    q=mx(p);q=q-A([.088,0,0]);y=q[...,1];z=q[...,2]
    w=np.interp(z,[-.1,-.07,0,.07,.12,.17,.2],[.028,.034,.034,.043,.045,.036,.02])
    sole=smax(smax(np.abs(q[...,0]-.006*ss(0,.12,z))-w-.004,np.abs(y-.016)-.016,.01),np.abs(z-.048)-.142,.03)
    up=smin(ell(q,(.004,.034,.105),(.044,.036,.078)),smin(ell(q,(0,.05,-.035),(.037,.05,.055)),cap(q,(0,.07,-.02),(0,.07,.06),.032,.022),.03),.03)
    up=smax(up,.02-y,.005);ank=cap(q,(0,.07,-.018),(0,.125,-.018),.041);return smin(smin(up,ank,.02),sole,.004)
EY=A([.0305,1.585,.0655])
def headS(p):
    q=mx(p)
    d=smin(ell(p,(0,1.602,-.014),(.0765,.098,.094)),ell(p,(0,1.541+.003*G['f'],.021),(.051-.005*G['f'],.063-.003*G['f'],.065-.003*G['f'])),.036)
    d=smin(d,ell(p,(0,1.502,.050),(.026,.018,.026)),.03)
    d=smin(d,ell(q,(.036,1.562,.050),(.024,.020,.024)),.028)
    d=smax(d,-ell(q,(.0315,1.585,.092),(.021,.011,.016)),.014)
    nose=smin(cap(p,(0,1.592,.079),(0,1.556,.094),.0065,.0095),ell(q,(.0085,1.553,.085),(.008,.0065,.009)),.008);d=smin(d,nose,.012)
    ear=smax(ell(q,(.0785,1.573,-.012),(.010,.029,.018)),-ell(q,(.089,1.575,-.006),(.006,.018,.010)),.006);d=smin(d,ear,.008)
    d=smin(d,ell(p,(0,1.524,.072),(.026,.013,.013)),.014)
    return smin(d,cap(p,(0,1.36,-.018),(0,1.53,-.010),.053-.005*G['f'],.050-.005*G['f']),.03)
def lids(p):
    q=mx(p);return smax(np.linalg.norm(q-EY,axis=-1)-.0162,-(np.abs(q[...,1]-EY[1]+.0005+.0012)-.0050-.0009*(1+G['f'])+((q[...,0]-EY[0])/.0175)**2*.0062),.0015)
def hairShort(p):
    q=mx(p);x,y,z=p[...,0],p[...,1],p[...,2]
    a=np.arctan2(x+.018,z+.012);th=np.arctan2(y-1.60,np.hypot(x,z+.012))
    st=np.sin(a*23+np.sin(th*5+a*3)*1.6)*.0020+np.sin(a*47+th*6+np.sin(a*7)*2)*.0010
    d=ell(p,(0,1.612,-.018),(.0875,.106,.1035))
    d=smin(d,ell(p,(0,1.545,-.062),(.066,.062,.052)),.04)
    d=smin(d,ell(p,(.020,1.678,.030),(.066,.034,.062)),.03)
    hl=1.632+.012*np.sin((x+.03)*30)+.004*np.sin(x*140)-.016*ss(.03,.075,np.abs(x));cut=smax(hl-y,-(z-.030-.25*np.clip(1.64-y,0,.1)),.012)
    face=smin(hl+.0-y,0*y+1,.001)
    front=np.minimum(hl-y, z-.026+ .22*np.clip(y-1.56,-.1,.08))
    d=smax(d,front,.010)
    side=np.minimum(1.585-y,z+.034);d=smax(d,side,.010)
    d=smax(d,1.498+.02*np.abs(x)/.06-y,.010)
    return d+st
def hair(p):
    H=G['hair'];q=mx(p);x,y,z=p[...,0],p[...,1],p[...,2];hat=G['hat']
    if H=='short' and not hat: return hairShort(p)
    a=np.arctan2(x+.012,z+.012);th=np.arctan2(y-1.60,np.hypot(x,z+.012));st=np.sin(a*21+np.sin(th*4+a*3)*1.2)*.0020+np.sin(a*45+np.sin(a*7)*2)*.0011
    vol={'crop':.004,'pony':.005,'bun':.005,'curly':.018}.get(H,.011)
    if hat: vol=.003
    d=ell(p,(0,1.606,-.016),(.0770+vol,.0985+vol,.0945+vol));d=smin(d,ell(p,(0,1.552,-.052),(.060+vol*.6,.055+vol*.6,.046+vol)),.035)
    hl={'crop':1.652,'pony':1.655,'bun':1.655,'curly':1.640}.get(H,1.626)+(.004*np.sin(x*140) if H in('bob','long','short') else 0)-.020*ss(.035,.075,np.abs(x))
    if H in('bob','long'):
        low=1.497 if H=='bob' else 1.30
        sh=np.sqrt((x/.0905)**2+((z+.020)/.100)**2)-1;w=np.interp(y,[1.28,1.45,1.60],[.098,.092,.0905]) if H=='long' else np.interp(y,[1.49,1.60],[.099,.0905])
        sh=(np.sqrt((x/w)**2+((z+.022)/(w*1.06))**2)-1)*w;sh=smax(sh,y-1.60,.02)
        if H=='long': back=np.interp(y,[1.28,1.36,1.44,1.52],[-.150,-.142,-.112,-.075]);sh=np.where(y<1.47,np.maximum(np.abs(z-back)-.024,np.abs(x)-.092),sh) if False else smin(smax(sh,1.47-y,.02),smax((np.sqrt((x/.094)**2+((z-back)/.030)**2)-1)*.030,y-1.53,.02),.03)
        d=smin(d,sh,.02);inner=np.maximum(np.abs(x)-.0715+.10*np.clip(1.56-y,0,.1),-(z+.018));d=smax(d,-np.maximum(inner,y-hl),.006);d=smax(d,low+.006*np.sin(a*9)-y,.008)
        st=np.sin(a*30+np.sin(y*14)*1.0)*.0020+np.sin(a*64)*.0009
    else:
        front=np.minimum(hl-y,z-.030+.22*np.clip(y-1.56,-.1,.08));d=smax(d,front,.008);side=np.minimum(1.588-y,z+.036);d=smax(d,side,.008);d=smax(d,1.502+.02*np.abs(x)/.06-y,.008)
    if H=='pony':
        t=[(0,1.640,-.118),(0,1.628,-.160),(.006,1.560,-.188),(.012,1.470,-.190),(.008,1.40,-.178)]
        for i,(u,v) in enumerate(zip(t,t[1:])): d=smin(d,cap(p,u,v,[.018,.026,.030,.024][i],[.026,.030,.024,.006][i]),.012)
        st=st+np.sin(x*400)*.0012*(z<-.12)
    if H=='bun': d=smin(d,ell(p,(0,1.712,-.058),(.040,.034,.040)),.008);st=st+np.sin(np.arctan2(y-1.712,x)*9+z*120)*.002*(y>1.69)
    if H=='curly': c=np.sin(x*190+1)*np.sin(y*180)*np.sin(z*185+.5);d=d-.0065*c-.003*n3(p,120);st=0
    d=d+st
    if hat: d=smax(d,y-1.655,.004)
    return d
def hat(p):
    q=mx(p);x,y,z=p[...,0],p[...,1],p[...,2];hb=1.628+.10*np.clip(-z-.02,0,.1)*0
    d=ell(p,(0,1.618,-.014),(.0885,.1045,.1065))
    if G['hat']=='beanie': a=np.arctan2(x,z+.014);d=d-.003+np.sin(a*46)*.0014;c=ss(1.664,1.658,y);d=d-.006*c;d=smin(d,np.linalg.norm(p-A([0,1.742,-.03]),axis=-1)-.024,.004);return smax(d,1.620-y,.006)
    d=smax(d,1.630-.14*np.clip(-z-.0,0,.09)-y,.004);a=np.arctan2(x,z+.014)
    d=d+.0012*np.exp(-(np.sin(a*3)/.06)**2);d=smin(d,np.linalg.norm((p-A([0,1.7235,-.014]))*A([1,1.6,1]),axis=-1)-.007,.002)
    br=np.maximum(np.abs(y-(1.640-.55*(z-.075)*.45-2.2*x*x))-.0032,np.sqrt((x/.076)**2+((z-.084)/.098)**2)*.076-.076);br=np.maximum(br,.045-z)
    return smin(d,br,.004)
def glasses(p):
    q=mx(p);zc=.0865-.9*(q[...,0]-.031)*np.abs(q[...,0])*2;e=np.abs(np.sqrt(((q[...,0]-.0318)/1.12)**2+(q[...,1]-1.582)**2)-.0172)
    d=np.sqrt(e**2+(p[...,2]-zc)**2)-.0016;d=np.minimum(d,cap(q,(0,1.586,.0915),(.0135,1.585,.0885),.0015));return np.minimum(d,cap(q,(.0515,1.586,.0835),(.0815,1.590,-.005),.0016))
def cross(p):
    x,y,z=p[...,0],p[...,1],p[...,2];n=A([.885,.466]);c=(x+.075)*n[0]+(y-1.42)*n[1];b=hoodie(p);d=smax(smax(b-.008,np.abs(c)-.011,.003),np.maximum(np.maximum(.945-y,y-1.47),np.abs(x)-.165),.003);return d
def cbox(p): d=rbox(p,(.135,.905,.158),(.082,.058,.026),.018);return np.minimum(smin(d,rbox(p,(.135,.925,.178),(.083,.040,.010),.008),.002),cap(p,(.150,.96,.155),(.165,.99,.12),.006))
def tie(p): x,y=p[...,0],p[...,1];b=hoodie(p);w=np.interp(y,[1.12,1.15,1.37,1.375,1.40],[.001,.021,.011,.015,.017]);return np.maximum(smax(b-.005,np.abs(x)-w,.003),np.maximum(np.maximum(1.12-y,y-1.405),-p[...,2]))
def hand(p):
    q=mx(p);W=WR+U*.004
    V=A([0,0,1.]);N=np.cross(U,V)
    def H(u,v,n=0): return W+U*u+V*v+N*n
    d=smin(cap(q,H(-.03,0),H(.02,0),.0255,.025),0*q[...,0]+9,.01)
    palm=smin(cap(q,H(.03,.018),H(.078,.026),.0165,.0135),cap(q,H(.03,-.014),H(.075,-.022),.0165,.0125),.03);palm=smin(palm,cap(q,H(.04,0),H(.078,0),.0155,.0135),.02)
    d=smin(d,palm,.02);s=-1
    for v,l in ((.0265,.066),(.009,.075),(-.0085,.070),(-.0245,.055)):
        a=H(.080,v);b=H(.080+l*.5,v*1.04,s*-.006);c=H(.080+l*.93,v*1.04,s*-.021);d=smin(d,smin(cap(q,a,b,.0092,.0084),cap(q,b,c,.0084,.0070),.004),.005)
    a=H(.022,.026,0);b=H(.058,.050,-.004*s);c=H(.088,.056,-.012*s);return smin(d,smin(cap(q,a,b,.0125,.0105),cap(q,b,c,.0105,.0080),.005),.014)
def pack(p):
    q=mx(p);y=p[...,1]
    d=rbox(p,(0,1.165,-.196),(.135,.205,.066),.052);d=d+n3(p,14,8)*.002
    d=smin(d,rbox(p,(0,1.075,-.262),(.108,.092,.034),.026),.006)
    d=smax(d,-(np.abs(d+.0)-.0)-1,.01)
    zip1=np.maximum(np.abs(y-1.262-.0)-.0022,-(p[...,2]+.205));d=np.maximum(d,-np.maximum(zip1,np.abs(d)-.0035))
    h=np.sqrt((np.sqrt(p[...,0]**2+((y-1.366)*1.1)**2)-.032)**2+((p[...,2]+.165))**2)-.0055
    return np.minimum(d,h)
ST=[(.078,1.365,-.135),(.088,1.425,-.060),(.094,1.428,.010),(.098,1.375,.085),(.104,1.28,.122),(.114,1.17,.127),(.134,1.08,.098),(.156,1.03,.020),(.150,1.0,-.075),(.118,.99,-.150)]
def strap(p):
    q=mx(p);y=p[...,1];b=hoodie(p);xs=np.interp(y,[1.03,1.12,1.22,1.34,1.42],[.150,.128,.110,.098,.090])
    w=np.interp(y,[1.03,1.13,1.20],[.010,.012,.023]);d=smax(smax(b-.0115,np.abs(q[...,0]-xs)-w,.005),np.maximum(1.035-y,-.115-p[...,2]),.004)
    e=smax(smax(b-.008,np.abs(y-1.04+.15*(p[...,2]-.05))-.010,.003),np.maximum(np.maximum(.1-q[...,0],q[...,0]-.205),p[...,2]-.085),.003)
    return np.minimum(d,e)
def cords(p):
    q=mx(p);return np.minimum(cap(q,(.024,1.405,.079),(.030,1.31,.1225),.0033),cap(q,(.030,1.31,.1225),(.0305,1.292,.124),.0044))
def brow(p):
    q=mx(p);x=q[...,0];t=np.clip((x-.014)/.034,0,1);yc=1.6075+.0052*np.sin(t*2.3)-.003*t
    return smax(headS(p)-.0022,np.maximum(np.abs(p[...,1]-yc)-np.interp(t,[0,.25,.7,1],[.0030,.0040,.0032,.0012])*(1-.3*G['f']),np.maximum(.014-x,x-.048)),.0015)
def lip(p):
    x,y=p[...,0],p[...,1];q=np.abs(x);m=1.5245-.0015*np.cos(x*160)
    up=np.maximum(y-(m+.0062-.0030*(q/.022)**2*2+.0012*np.cos(q*330)),m+.0006-y);lo=np.maximum(m-.0006-y,(m-.0072+.0072*(q/.021)**2)-y)if False else np.maximum(y-(m-.0006),(m-.0078+.0078*(q/.021)**2)-y)
    return smax(headS(p)-.0016,np.maximum(np.minimum(up,lo),.06-p[...,2]),.0015)
def paint(name,v):
    q=mx(v);y=v[:,1];x=v[:,0];z=v[:,2];one=np.ones((len(v),1));g=lambda k:col(G[k])*one
    C=dict(skin=col(G['skin']),hair=col(G['hairc']),hood=col(G['topc']),pant=col(G['botc']),shoe=col(G['shoec']),pack=col(G['bagc']),lip=col(G['lip']))
    if name=='hat': c=g('hatc');return np.where(((G['hat']=='beanie')&(y>1.722))[:,None],col('#e9e6df'),c),.9
    if name=='glasses': return col('#1c1d20')*one,.3
    if name in('cross','cbox'): return g('bagc')*(1-.2*(name=='cross')),.5
    if name=='tie': return col(G['acc'])*one,.6
    if name=='limb': return C['skin']*one,.55
    if name=='skirt':
        c=g('botc')
        if G['pat'] in('check','floral'):
            a=np.arctan2(x,z)*.2
            if G['pat']=='check': m=((np.sin(a*190)>.55)*.5+(np.sin(y*150)>.55)*.5)[:,None];c=c*(1-.35*m)+col('#c9ced8')*.12*m
            else: m=((np.sin(a*210+np.sin(y*60)*2)*np.sin(y*95+np.cos(a*120)*2))>.62)[:,None];c=np.where(m,col('#f4efe2'),c)
        return c,.85
    if name=='skin':
        c=np.tile(C['skin'],(len(v),1))
        l=np.exp(-((v[:,0]/.021)**2+((y-1.5232)/.0075)**2)**2)*(v[:,2]>.07);c=c+(C['lip']-c)*l[:,None]*0
        b=np.exp(-((q[:,0]-.043)/.02)**2-((y-1.552)/.016)**2)*(v[:,2]>.03);c=c+(col('#e59a80')-c)*b[:,None]*.35
        n=np.exp(-((v[:,0])/.012)**2-((y-1.553)/.01)**2)*(v[:,2]>.08);c=c+(col('#e2a084')-c)*n[:,None]*.3;return c,.55
    if name=='hair': a=np.arctan2(v[:,0]+.018,v[:,2]+.012);k=1+.16*np.sin(a*31+np.sin(y*60)*1.2);return C['hair']*k[:,None],.5
    if name=='hood':
        c=C['hood']*(1+.03*n3(v,60)[:,None]);T=G['top'];pt=G['pat'];front=(z>.02)
        if T in('hoodie','knit','jacket'): c=c*(1-.13*(ss(HEM+.033,HEM+.023,y)*(q[:,0]<.21))[:,None])
        if pt=='stripe': c=np.where(((np.sin((y-.9)*2*np.pi/.052)>.25)&(y<1.40))[:,None],col(G['acc']),c)
        if pt=='floral': a=np.arctan2(x,z)*.2;m=((np.sin(a*210+np.sin(y*60)*2)*np.sin(y*95+np.cos(a*120)*2))>.62)[:,None];c=np.where(m,col('#f4efe2'),c)
        if T in('coat','shirt') or pt=='blazer':
            by=np.abs(((y-HEM)/.095+.5)%1-.5)*.095;bt=((x+.002)**2+by**2<.007**2)&front&(y<(1.18 if pt=='blazer' or T=='coat' else 1.40));c=np.where(bt[:,None],col('#d8c9a0') if pt=='blazer' else c*.55 if T=='coat' else col('#dcdcdc'),c)
            if T=='coat' or pt=='blazer': m=(q[:,0]<.30*(y-1.18)+.004)&(y>1.17)&front;c=np.where(m[:,None],col(G['in_']),c)
        if T in('jacket','puffer') and pt!='blazer': c=np.where(((np.abs(x-.012)<.0065)&front)[:,None],c*.45,c)
        if pt=='logo': c=np.where(((np.abs(y-1.235)<.018)&(q[:,0]<.062)&front&(np.sin(x*260)>-.45))[:,None],col(G['acc']),c)
        if pt=='side': c=np.where(((np.abs((q-SH)@A([0,0,1.]))<.012)&(((q-SH)@U)>.02)&(q[:,0]>.19)&((q-SH)@A([np.cos(ang),np.sin(ang),0])>.0))[:,None],col(G['acc']),c)
        return c,(.45 if T=='puffer' else .88)
    if name=='pant':
        c=np.tile(C['pant'],(len(v),1))*(1+.05*n3(v,70)[:,None]);s=np.exp(-((v[:,2]+.003)/.0035)**2)*(q[:,0]>.12)*(y<.8);return c*(1-.25*s[:,None]),.85
    if name=='shoe':
        c=np.tile(C['shoe'],(len(v),1));s=(y<.031)[:,None];c=np.where(s,col('#fbfaf6') if C['shoe'].mean()>.3 else C['shoe']*.6,c);z=v[:,2]
        a=(y>.045)&(z<-.055);b=(np.abs(z-.045+.55*(y-.06))<.009)&(y>.04)&(y<.082);c=np.where((a|b)[:,None],col(G['acc']) if C['shoe'].mean()>.45 else C['shoe']*1.35,c);ln=(y>.066)&(z>.02)&(z<.1)&(np.sin(z*330)>.2)&(np.abs(q[:,0]-.088)<.02);return np.where(ln[:,None],col('#ffffff') if C['shoe'].mean()>.3 else c,c),.6
    if name=='pack':
        c=np.tile(C['pack'],(len(v),1));t=(y<1.0)[:,None];c=np.where(t,C['pack']*.5,c);return c*(1+.04*n3(v,50)[:,None]),.75
    if name=='strap': return np.tile(C['pack']*.55,(len(v),1)),.75
    if name=='cords': return np.tile(col('#f1efe8'),(len(v),1)),.8
    if name=='brow': return np.tile(col(G['brow'] or G['hairc'])*.9,(len(v),1)),.8
    if name=='lip': return np.tile(C['lip'],(len(v),1)),.42
    if name=='lids': return np.tile(C['skin']*.93,(len(v),1)),.55
B={n:i for i,n in enumerate('root hips spine chest neck head armL foreL handL armR foreR handR thighL shinL footL thighR shinR footR'.split())}
def weights(name,v):
    n=len(v);W=np.zeros((n,18));y=v[:,1];q=mx(v);R=v[:,0]<0   # L = +x
    def put(b,w): W[:,B[b]]+=w
    def lr(b,w): W[np.arange(n),np.where(R,B[b+'R'],B[b+'L'])]+=w
    if name in('brow','lip','lids','eye','hat','glasses'): put('head',1.)
    elif name=='hair': h=ss(1.36,1.53,y) if G['hair'] in('long','pony') else np.ones(n);k=h*ss(-.30,-.17,v[:,2]) if G['hair']=='pony' else h;put('head',k);put('chest',1-k)
    elif name=='skin' : 
        h=ss(1.465,1.515,y);nk=ss(1.39,1.43,y);hn=q[:,0]>.2
        put('head',np.where(hn,0,h));put('neck',np.where(hn,0,(1-h)*nk));put('chest',np.where(hn,0,(1-h)*(1-nk)));lr('hand',hn*1.)
    elif name in('pack',): put('chest',1.)
    elif name=='shoe': lr('foot',1.)
    elif name=='limb':
        if len(v) and y.max()>1.0: t=(q-ELB)@U;f=ss(-.04,.04,t);lr('arm',1-f);lr('fore',f)
        else: k=ss(.45,.53,y);lr('thigh',k);lr('shin',1-k)
    elif name=='cbox': put('hips',1.)
    elif name=='skirt' or name=='hood' and G['top']=='coat' and 0: pass
    elif name=='pant':
        t=ss(.80,.93,y);k=ss(.43,.55,y);a=ss(.055,.11,y)*.0+1;put('hips',t);s=ss(-.02,.02,v[:,0]);th=(1-t)*k;sh=(1-t)*(1-k)
        put('thighL',th*s);put('thighR',th*(1-s));put('shinL',sh*s);put('shinR',sh*(1-s))
    else:
        dt=torso(v);da=arm(v);ar=ss(-.028,.030,dt-da) if name in('hood','strap','cross') else np.zeros(n)
        ar=ar*ss(.10,.16,q[:,0])
        if 1: 
            t=(q-ELB)@U;f=ss(-.05,.05,t);lr('arm',ar*(1-f));lr('fore',ar*f)
        c=ss(1.10,1.24,y);h=ss(1.06,.92,y);m=1-ar;nk=ss(1.40,1.46,y)*.35*(name!='strap');put('hips',m*h);put('spine',m*(1-h)*(1-c));put('chest',m*(1-h)*c*(1-nk));put('neck',m*(1-h)*c*nk)
        if name=='hood' and G['top']=='coat':
            t=ss(.90,.62,y)*.85*(q[:,0]<.23)*(1-ar);W*=(1-t)[:,None];s=ss(-.09,.09,v[:,0]);put('thighL',t*s);put('thighR',t*(1-s))
    if name=='skirt': W[:]=0;t=ss(.94,.60,y)*.85;s=ss(-.11,.11,v[:,0]);put('hips',1-t);put('thighL',t*s);put('thighR',t*(1-s))
    W/=W.sum(1,keepdims=True);return W
LODK=float(__import__('os').environ.get('LODK','1'))  # 12-17: phone LOD - coarser grid for body/clothes (h>=.007), mild for small parts
def field(f,lo,hi,h):
    h=h*(LODK if h>=.007 else 1+(LODK-1)*.35)
    ax=[np.arange(l,u+h,h) for l,u in zip(lo,hi)];g=np.stack(np.meshgrid(*ax,indexing='ij'),-1);d=np.empty(g.shape[:3])
    for i in range(len(ax[0])): d[i]=f(g[i])
    v,t,_,_=marching_cubes(d,0,spacing=(h,)*3);v=v+A(lo);return v,t
def parts():
    L=[('skin',headS,(-.1,1.36,-.13),(.1,1.72,.12),.0056),('skin',hand,(-.49,.66,-.06),(.49,.96,.09),.0078),('lids',lids,(-.06,1.56,.045),(.06,1.61,.09),.0030),('hair',hair,(-.12,1.27,-.23),(.12,1.77,.11),.0066),('brow',brow,(-.055,1.595,.045),(.055,1.62,.095),.0026),('lip',lip,(-.03,1.508,.055),(.03,1.54,.1),.0022),
     ('hood',hoodie,(-.48,HEM-.03,-.22),(.48,1.50,.22),.0098 if G['top']=='coat' or G['pat'] in('blazer','logo') else .0125),('shoe',shoe,(-.15,-.012,-.12),(.15,.18,.215),.0095)]
    b=G['bot']
    if b in('skirt','long'): L+=[('skirt',skirtM,(-.25,.27,-.22),(.25,1.02,.21),.0125)]
    else: L+=[('pant',pants,(-.22,.05,-.17),(.22,1.04,.16),.0150)]
    if b in('skirt','long','shorts'): L+=[('limb',legskin,(-.18,.07,-.11),(.18,.80,.10),.0125)]
    if G['top']=='tee': L+=[('limb',armskin,(-.45,.86,-.07),(.45,1.36,.07),.0105)]
    if G['top']=='hoodie': L+=[('cords',cords,(-.04,1.28,.07),(.04,1.42,.135),.0040)]
    if G['bag']=='pack': L+=[('pack',pack,(-.16,.94,-.32),(.16,1.42,-.10),.0130),('strap',strap,(-.22,1.0,-.13),(.22,1.47,.18),.0095)]
    if G['bag']=='cross': L+=[('cross',cross,(-.2,.92,-.18),(.2,1.5,.2),.0080),('cbox',cbox,(.03,.83,.10),(.24,1.01,.21),.0080)]
    if G['hat']: L+=[('hat',hat,(-.11,1.60,-.14),(.11,1.78,.20),.0062)]
    if G['glasses']: L+=[('glasses',glasses,(-.09,1.555,-.02),(.09,1.61,.105),.0026)]
    if G['pat']=='blazer': L+=[('tie',tie,(-.03,1.10,.04),(.03,1.42,.16),.0060)]
    return L
def solid(p): return np.minimum.reduce([hoodie(p),skirtM(p) if G['bot'] in('skirt','long') else pants(p),shoe(p),headS(p),hair(p),hand(p)]+([pack(p)] if G['bag']=='pack' else []))
def add(v,n,c,r,w,t):
    global off
    P_.append(v);N_.append(n);K_.append(np.c_[np.clip(c,0,1),np.full(len(v),r)]);W_.append(w);I_.append(t+off);off+=len(v)
def build(path,**cfg):
  global P_,N_,K_,W_,I_,off
  setup(**cfg);P_,N_,K_,W_,I_=[],[],[],[],[];off=0
  for name,f,lo,hi,h in parts():
      v,t=field(f,lo,hi,h)
      pass
      if f is hand: m=(mx(v)-WR)@U;keep=(m>-.028)[t].all(1);t=t[keep]
      if name=='skin' and f is headS: keep=(v[t][:,:,1]>1.385).all(1);t=t[keep]
      u=np.unique(t);mp=np.zeros(len(v),int);mp[u]=np.arange(len(u));v=v[u];t=mp[t]
      e=.0025 if h<.007 else .004;n=np.stack([f(v+d)-f(v-d) for d in np.eye(3)*e],-1);n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9
      a,b,c=v[t[:,0]],v[t[:,1]],v[t[:,2]];fl=(np.cross(b-a,c-a)*n[t[:,0]]).sum(1)
      if np.median(fl)<0: t=t[:,::-1]
      ao=np.zeros(len(v))
      for dd in (.012,.03,.06,.1): ao+=np.clip(1-solid(v+n*dd)/dd,0,1)*.25
      cc,r=paint(name,v);cc=cc*(1-.55*np.clip(ao-.08,0,1))[:,None]
      add(v,n,cc,r,weights(name,v),t)
  # 눈
  for s in(1,-1):
      c=EY*A([s,1,1]);th=np.linspace(0,np.pi,25);ph=np.linspace(0,2*np.pi,29);T,H=np.meshgrid(th,ph,indexing='ij');n=np.stack([np.sin(T)*np.cos(H),np.sin(T)*np.sin(H),np.cos(T)],-1).reshape(-1,3)
      v=c+n*.0148;T=T.ravel();cc=np.where((T<.17)[:,None],col('#0d0a08'),np.where((T<.46)[:,None],col('#4a2f1e'),col('#eeeae4')))
      gl=((n[:,0]-.14)**2+(n[:,1]-.17)**2<.004);cc=np.where(gl[:,None],1.,cc);i=np.arange(24*28).reshape(24,28)+np.arange(24)[:,None];i=i.ravel();t=np.r_[np.c_[i,i+29,i+1],np.c_[i+1,i+29,i+30]]
      a,b,d=v[t[:,0]],v[t[:,1]],v[t[:,2]]
      if ((np.cross(b-a,d-a)*n[t[:,0]]).sum(1)).sum()<0:t=t[:,::-1]
      add(v,n,cc,.15,weights('eye',v),t)
  v=np.concatenate(P_);hs=G['hd'];hw=(np.concatenate(W_)[:,[5]].clip(0,1));pv=A([0,1.47,-.01]);v=v+(v-pv)*(hs-1)*hw;n=np.concatenate(N_);k=np.concatenate(K_);w=np.concatenate(W_);t=np.concatenate(I_)
  si=np.argsort(-w,1)[:,:4];sw=np.take_along_axis(w,si,1);sw/=sw.sum(1,keepdims=True);q=np.round(sw*255).astype(int);q[:,0]+=255-q.sum(1)
  assert len(v)<65536,len(v)
  J=[(0,0,0),(0,.93,0),(0,1.04,-.005),(0,1.20,-.01),(0,1.44,-.018),(0,1.505,-.012)]
  for s in(1,-1): J+=[tuple(x*A([s,1,1])) for x in(SH,ELB,WR)]
  for s in(1,-1): J+=[tuple(x*A([s,1,1])) for x in(HIP,KNE,ANK)]
  v=v*G['k'];J=A(J,float)*G['k']
  with open(path,'wb') as f:
      f.write(struct.pack('<4sIII',b'PRS1',len(v),len(t)*3,len(J)));f.write(np.asarray(J,'<f4').tobytes())
      f.write(np.round(v*16000).astype('<i2').tobytes())
      if len(v)%2: f.write(b'\0\0')
      f.write(np.c_[np.round(n*127),np.zeros(len(v))].astype('i1').tobytes());f.write(np.round(k*255).astype('u1').tobytes());f.write(si.astype('u1').tobytes());f.write(q.astype('u1').tobytes());f.write(t.astype('<u2').tobytes())
  print(path[-6:],len(v),len(t))

BK,DB,BR,LB,GY,WH='#1d1a19','#2b211c','#4a3022','#7a4e30','#8b8a88','#d9d7d2'
PEOPLE=[
 dict(top='hoodie',topc='#5d7ca3',bag='pack',bagc='#c9a16b'),
 dict(f=1,k=.965,hair='long',hairc=BR,top='knit',topc='#e9dfca',bot='slim',botc='#50688c',bag='cross',bagc='#7a4a32',shoec='#f1efe9',acc='#b9a38a',lip='#cf6f6b'),
 dict(k=1.03,hair='crop',hat='cap',hatc='#26385c',top='tee',topc='#f2f1ec',pat='logo',acc='#c4453a',bot='shorts',botc='#8a8468',skin='#dca882'),
 dict(f=1,k=.98,hair='bob',hairc=BK,top='coat',topc='#c8ab82',bot='slim',botc='#26272b',shoec='#2a2625',in_='#f1ede4',lip='#c4585c'),
 dict(k=.98,hair='short',hairc=GY,top='puffer',topc='#2f4058',bot='wide',botc='#5e564b',glasses=1,shoec='#59504a',skin='#dfae8c'),
 dict(f=1,k=.91,hair='curly',hairc='#6d6763',top='puffer',topc='#8c3347',bot='wide',botc='#3d3a45',shoec='#d7c9b8',skin='#e3b494',acc='#8c3347'),
 dict(f=1,k=.97,hair='pony',hairc=DB,top='jacket',topc='#e58a96',pat='side',acc='#ffffff',bot='slim',botc='#222327',shoec='#f5f3f0'),
 dict(k=1.02,hair='short',hairc=BK,top='shirt',topc='#f1f3f6',bot='pants',botc='#2c3344',shoec='#241d1a',bag='cross',bagc='#2b2523'),
 dict(f=1,k=.955,hair='bun',hairc=BR,top='knit',topc='#5f8466',pat='floral',bot='skirt',botc='#5f8466',shoec='#e6d8c4',acc='#cdb79a',lip='#d1625f'),
 dict(k=.74,hd=1.17,hair='crop',hat='cap',hatc='#d3473d',top='tee',topc='#f3c64a',bot='shorts',botc='#3f5f8f',bag='pack',bagc='#3f78b5',acc='#d3473d',skin='#eec3a3'),
 dict(f=1,k=.70,hd=1.18,hair='pony',hairc=BR,top='hoodie',topc='#eba4b5',bot='skirt',botc='#6d6f9c',bag='pack',bagc='#b58bd0',acc='#e58a96',skin='#f0c8aa'),
 dict(k=1.04,hair='crop',hat='beanie',hatc='#b8522f',top='puffer',topc='#2a2c31',bot='pants',botc='#46597a',shoec='#c8a271',acc='#8a6238'),
 dict(f=1,k=.96,hair='long',hairc=LB,top='hoodie',topc='#b4b7bb',bot='shorts',botc='#4f6a92',shoec='#f3f2ef',acc='#b4b7bb',lip='#d9736f'),
 dict(k=1.01,hair='curly',hairc=BK,top='tee',topc='#efece3',pat='stripe',acc='#2f4770',bot='wide',botc='#b9a583',shoec='#ece7dc'),
 dict(f=1,k=.975,hair='long',hairc=BK,hat='cap',hatc='#e8e2d4',top='jacket',topc='#6f7350',bot='pants',botc='#5b7396',bag='cross',bagc='#23211f',shoec='#f2f0ea',acc='#6f7350'),
 dict(k=1.03,hair='short',hairc=DB,top='coat',topc='#4a4d54',bot='pants',botc='#2b2c31',glasses=1,shoec='#2a2320',in_='#d9dde2'),
 dict(f=1,k=.95,hair='bob',hairc=BR,top='knit',topc='#d3a13c',bot='long',botc='#34415f',glasses=1,shoec='#5b3a2a',lip='#c8656a'),
 dict(k=.99,hair='short',hairc=BK,top='jacket',topc='#2b3a5c',pat='blazer',acc='#8d2f3a',bot='pants',botc='#7a7f88',bag='pack',bagc='#33363d',shoec='#f0eeea'),
 dict(f=1,k=.935,hair='pony',hairc=BK,top='jacket',topc='#2b3a5c',pat='blazer',acc='#8d2f3a',bot='skirt',botc='#69707e',bag='pack',bagc='#e7dccb',shoec='#3a302c'),
 dict(k=.955,hair='short',hairc=WH,brow='#a9a6a0',top='jacket',topc='#b9a681',bot='wide',botc='#4c4a4e',hat='cap',hatc='#5c5344',glasses=1,shoec='#6a574a',acc='#6a574a',skin='#dba987'),
 dict(f=1,k=.965,hair='pony',hairc=BR,hat='cap',hatc='#f0eadc',top='hoodie',topc='#86ab9c',bot='slim',botc='#4a4d55',shoec='#f3f1ec',acc='#86ab9c',lip='#d26b67'),
 dict(f=1,k=.955,hair='long',hairc=BK,top='puffer',topc='#e98a73',bot='slim',botc='#3e4350',bag='cross',bagc='#d9c7a8',shoec='#f3f1ec',acc='#e98a73',lip='#d06a68')]
if __name__=='__main__':
    only=[int(a) for a in sys.argv[2:]] or range(1,23)
    for i in only: build(f'{sys.argv[1]}/{i:02d}.bin',**PEOPLE[i-1])
