# 산책하는 강아지(갈색 토이푸들) - danji/people/dog.bin. 앞쪽 +z, 발바닥 y=0, 관절 14개.  사용: python dog.py 출력폴더
import sys, struct, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from people import *
J=[(0,.225,-.02),(0,.285,.115),(0,.385,.155),(0,.268,-.150),(.058,.375,.150),(-.058,.375,.150)]   # 몸, 목, 머리, 꼬리, 귀 좌우
for z,yt,yk in((.098,.185,.105),(-.112,.185,.105)):
    for s in(1,-1): J+=[(s*.050,yt,z),(s*.052,yk,z-(.018 if z<0 else 0))]                             # 앞다리 좌우(위·아래), 뒷다리 좌우
FUR=.0
def cur(p,f=1.):  # 곱슬 털: 흐트러뜨린 작은 알갱이
    w=p+np.stack([n3(p,38,1),n3(p,38,5),n3(p,38,9)],-1)*.010
    a=w*A([205,190,205])*f
    c=np.sin(a[...,0]+1.1*np.sin(a[...,1]*.5))*np.sin(a[...,1]+np.sin(a[...,2]*.6))*np.sin(a[...,2]+np.sin(a[...,0]*.4))
    b=w*A([95,88,95])*f; return .0046*c+.0030*np.sin(b[...,0]+1)*np.sin(b[...,1])*np.sin(b[...,2]+.6)+.0022*n3(p,64,3)
def legf(q):
    f=smin(cap(q,(.046,.215,.085),(.052,.105,.100),.044,.033),cap(q,(.052,.105,.100),(.052,.034,.104),.033,.031),.02)
    b=smin(ell(q,(.046,.205,-.105),(.046,.070,.058)),smin(cap(q,(.052,.160,-.112),(.054,.100,-.135),.038,.031),cap(q,(.054,.100,-.135),(.053,.034,-.118),.031,.030),.02),.025)
    return smin(f,b,.004)
def pawf(q): return np.minimum(ell(q,(.052,.017,.116),(.024,.019,.032)),ell(q,(.053,.017,-.106),(.024,.019,.032)))
def body(p):
    q=mx(p);d=smin(ell(p,(0,.232,.055),(.074,.080,.088)),ell(p,(0,.240,-.080),(.066,.068,.090)),.06)
    d=smin(d,ell(p,(0,.222,.120),(.052,.066,.040)),.03);d=smin(d,legf(q),.018)
    d=smin(d,cap(p,(0,.265,.095),(0,.365,.145),.050,.048),.03)
    return d
def headf(p):
    q=mx(p);d=smin(ell(p,(0,.408,.160),(.075,.069,.070)),ell(p,(0,.446,.150),(.064,.049,.058)),.02)
    return smin(d,ell(p,(0,.378,.222),(.039,.031,.036)),.018)
def muz(p): return ell(p,(0,.381,.232),(.0335,.0265,.034))
def earf(p):
    q=mx(p);u=q-A([.078,.372,.146]);r=.16;x=u[...,0]*np.cos(r)-u[...,1]*np.sin(r)*-1;y=-u[...,0]*np.sin(r)+u[...,1]*np.cos(r);e=np.stack([x,y,u[...,2]],-1)
    return smin(ell(e,(0,-.012,0),(.021,.060,.036)),cap(q,(.052,.418,.150),(.074,.385,.148),.020,.022),.02)
def tailf(p): return smin(cap(p,(0,.262,-.140),(0,.315,-.182),.017,.014),ell(p,(0,.345,-.194),(.034,.036,.034)),.010)
def eyeh(p): q=mx(p); return np.linalg.norm(q-A([.0275,.412,.2235]),axis=-1)
def fur(p):
    q=mx(p);m=muz(p);k=ss(.0,.030,eyeh(p)-.011)*ss(-.005,.018,np.linalg.norm(p-A([0,.392,.264]),axis=-1)-.012)
    d=smin(body(p),headf(p),.018);d=smin(d,tailf(p),.012);c=cur(p)*(.22+.78*k)
    d=d+c; d=smin(d,earf(p)+cur(p,.9)*1.05,.006);d=smin(d,pawf(q)+cur(p)*.45,.010)
    d=smax(d,-(eyeh(p)-.0125),.006)                       # 눈자리
    d=d+.0045*np.exp(-(np.abs(p[...,1]-.3715-.25*q[...,0])/.0030)**2)*(p[...,2]>.235)*(q[...,0]<.024)  # 입
    return smax(d,-p[...,1]+.001,.003)
def nose(p): q=mx(p);return smax(smin(ell(p,(0,.3925,.2635),(.0115,.0085,.0085)),ell(q,(.0062,.3895,.2650),(.0062,.0052,.0062)),.004),-ell(q,(.0062,.3895,.2725),(.0026,.0021,.0032)),.0015)
def collar(p):   # 빨간 목줄: 목을 감은 납작한 띠
    n=A([0,.895,.447]);c=A([0,.318,.122]);u=p-c;h=u@n;r=np.sqrt(np.maximum((u**2).sum(-1)-h*h,0));return smax(np.abs(r-.0565)-.0030,np.abs(h)-.0085,.002)
def tag(p): q=p-A([0,.284,.1835]);return smax(np.sqrt(q[...,0]**2+q[...,1]**2)-.0115,np.abs(q[...,2]+.2*q[...,1])-.0020,.001)
SEG=[((0,.235,.06),(0,.235,-.11)),((0,.285,.105),(0,.34,.135)),((0,.40,.15),(0,.385,.235)),((0,.275,-.155),(0,.345,-.195)),((.060,.40,.148),(.082,.33,.146)),((-.060,.40,.148),(-.082,.33,.146))]
for z,zk,zf in((.092,.100,.108),(-.110,-.135,-.112)):
    for s in(1,-1): SEG+=[((s*.048,.180,z),(s*.052,.112,zk)),((s*.052,.095,zk),(s*.053,.015,zf))]
RAD=A([.070,.046,.062,.026,.020,.020]+[.034,.030]*4)
def wdog(v):
    D=np.stack([cap(v,a,b,0.) for a,b in SEG],1)-RAD;side=v[:,0]
    for i in(4,6,7,10,11): D[:,i]+=np.where(side<-.004,.5,0)
    for i in(5,8,9,12,13): D[:,i]+=np.where(side>.004,.5,0)
    W=np.exp(-(D-D.min(1,keepdims=True))/.0085);return W/W.sum(1,keepdims=True)
CF,CD,CL=col('#ab7147'),col('#683f26'),col('#cf9c70')
def one(v,n,c,r,w,t):
    global off
    P.append(v);N.append(n);K.append(np.c_[np.clip(c,0,1),np.full(len(v),r)]);W.append(w);I.append(t+off);off+=len(v)
P,N,K,W,I=[],[],[],[],[];off=0
def mesh(f,lo,hi,h,e,paintf,r,wf,occ=True):
    v,t=field(f,lo,hi,h);n=np.stack([f(v+d)-f(v-d) for d in np.eye(3)*e],-1);n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9
    a,b,c=v[t[:,0]],v[t[:,1]],v[t[:,2]]
    if np.median((np.cross(b-a,c-a)*n[t[:,0]]).sum(1))<0: t=t[:,::-1]
    ao=np.zeros(len(v))
    if occ:
        for dd in(.012,.03,.06): ao+=np.clip(1-np.minimum(fur(v+n*dd),collar(v+n*dd))/dd,0,1)/3
    one(v,n,paintf(v)*(1-.5*np.clip(ao-.1,0,1))[:,None],r,wf(v),t);print(f.__name__,len(v),len(t))
def furc(v):
    c=cur(v)/.0075;q=mx(v);k=np.clip(.55-.55*c,0,1)[:,None];o=CD+(CF-CD)*np.clip(k*1.9,0,1)+(CL-CF)*np.clip(k*1.9-1,0,1)*.75
    e=np.clip(ss(.004,-.004,earf(v)-.004),0,1)[:,None];o=o*(1-.16*e)
    m=ss(.016,.0,muz(v)-.004)[:,None]*(v[:,2:3]>.2);o=o+(CL*1.03-o)*.45*m
    ey=np.exp(-(np.maximum(eyeh(v)-.011,0)/.0045)**2)[:,None];o=o+(col('#3a2114')-o)*.75*ey
    li=np.exp(-(np.abs(v[:,1]-.3715-.25*q[:,0])/.0022)**2)*(v[:,2]>.24)*(q[:,0]<.022);return o+(col('#3a2114')-o)*(li*.8)[:,None]
fix=lambda i:(lambda v:np.eye(14)[np.full(len(v),i)])
mesh(fur,(-.125,-.004,-.245),(.125,.515,.285),.0050,.0016,furc,1.,wdog)
mesh(nose,(-.018,.376,.250),(.018,.406,.278),.0016,.0008,lambda v:np.tile(col('#1a1412'),(len(v),1)),.28,fix(2),False)
mesh(collar,(-.075,.265,.045),(.075,.372,.200),.0030,.001,lambda v:np.tile(col('#c22f38'),(len(v),1)),.6,fix(1),False)
mesh(tag,(-.015,.268,.176),(.015,.300,.191),.0014,.0008,lambda v:np.tile(col('#e2b74a'),(len(v),1)),.3,fix(1),False)
for s in(1,-1):
    c=A([s*.0275,.412,.2225]);th=np.linspace(0,np.pi,13);ph=np.linspace(0,2*np.pi,17);T,H=np.meshgrid(th,ph,indexing='ij');n=np.stack([np.sin(T)*np.cos(H),np.sin(T)*np.sin(H),np.cos(T)],-1).reshape(-1,3)
    v=c+n*.0118;cc=np.tile(col('#120c09'),(len(v),1));g=((n[:,0]-.25)**2+(n[:,1]-.42)**2<.035)&(n[:,2]>0);cc=np.where(g[:,None],1.,cc);i=(np.arange(12*16).reshape(12,16)+np.arange(12)[:,None]).ravel();t=np.r_[np.c_[i,i+17,i+1],np.c_[i+1,i+17,i+18]]
    a,b,d=v[t[:,0]],v[t[:,1]],v[t[:,2]]
    if (np.cross(b-a,d-a)*n[t[:,0]]).sum()<0:t=t[:,::-1]
    one(v,n,cc,.12,fix(2)(v),t)
v,n,k,w,t=map(np.concatenate,(P,N,K,W,I));assert len(v)<65536
si=np.argsort(-w,1)[:,:4];sw=np.take_along_axis(w,si,1);sw/=sw.sum(1,keepdims=True);q=np.round(sw*255).astype(int);q[:,0]+=255-q.sum(1)
with open(sys.argv[1]+'/dog.bin','wb') as f:
    f.write(struct.pack('<4sIII',b'PRS1',len(v),len(t)*3,len(J)));f.write(A(J,'<f4').astype('<f4').tobytes());f.write(np.round(v*16000).astype('<i2').tobytes())
    if len(v)%2:f.write(b'\0\0')
    f.write(np.c_[np.round(n*127),np.zeros(len(v))].astype('i1').tobytes());f.write(np.round(k*255).astype('u1').tobytes());f.write(si.astype('u1').tobytes());f.write(q.astype('u1').tobytes());f.write(t.astype('<u2').tobytes())
print('joints',len(J),'v',len(v),'t',len(t))
