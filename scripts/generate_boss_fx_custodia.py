"""Lote 1: Custodia de la Savia Ciega. Tiras pixel art de 16 frames (192x108)."""
import math, random, os
from PIL import Image, ImageDraw
W,H,N=192,108,16
P=(48,70); B=(148,52); G=88
INK=(14,24,16,255); BARK=(92,58,34,255); WOOD=(150,103,55,255); LEAF=(61,140,58,255)
SAP=(149,225,85,255); GLOW=(226,255,160,255); WHITE=(255,255,240,255)
VEN=(150,70,180,255); STONE=(110,118,104,255)
def a(c,v): return c[:3]+(max(0,min(255,int(v))),)
def line(d,p,c,w):
    d.line(p,fill=INK,width=w+2); d.line(p,fill=c,width=w)
def poly(d,p,c): d.polygon(p,fill=c,outline=INK)
def dot(d,x,y,r,c): d.ellipse((x-r,y-r,x+r,y+r),fill=c)
def burst(d,x,y,r,c,n=10):
    for i in range(n):
        q=i*6.283/n
        d.line((x+math.cos(q)*r*.4,y+math.sin(q)*r*.4,x+math.cos(q)*r,y+math.sin(q)*r),fill=c,width=2)
def cracks(d,x,L,c,rnd):
    for s in (-1,1,-1,1):
        p=[(x,G)]
        for i in range(1,5): p.append((x+s*L*i/4,G+rnd.randint(-2,9)))
        d.line(p,fill=INK,width=4); d.line(p,fill=c,width=1)

def root_snare(d,t,r):
    g=min(1,t*1.6)
    for i,o in enumerate((-34,-23,-12,13,24,35)):
        pts=[(P[0]+o*(1-.8*g*(k/8)**2)+math.sin(k*1.3+i+t*7)*3,G+6-k*8*g) for k in range(9)]
        line(d,pts,BARK if i%2 else WOOD,4)
        for x,y in pts[2::2]: poly(d,[(x,y),(x+(6 if o<0 else -6),y-4),(x,y+3)],LEAF)
    if t>.65: burst(d,*P,int((t-.65)*90),SAP)
def sap_lantern(d,t,r):
    x,y=B
    if t<.55:
        for i in range(24):
            q=i*.9+t*5; k=(1-t/.55)*50+6
            dot(d,x+math.cos(q)*k,y+math.sin(q)*k,1,SAP)
        dot(d,x,y,int(t*30),LEAF); dot(d,x,y,int(t*18),GLOW)
    else:
        u=(t-.55)/.45
        for w,c in ((22,LEAF),(14,SAP),(5,WHITE)):
            d.polygon([(x,y-3),(x,y+3),(P[0]-20,P[1]+w*(1-u*.6)),(P[0]-20,P[1]-w*(1-u*.6))],fill=c)
        burst(d,*P,int(14+u*30),GLOW,14)
def splinter_rain(d,t,r):
    for i in range(38):
        x=r.randint(8,120); s=r.random()*.6; u=(t-s)/.35
        if 0<u<1:
            px,py=x+30*(1-u),-10+u*(G+10)
            poly(d,[(px,py),(px+5,py-13),(px+8,py-11)],WOOD if i%3 else SAP)
        elif 1<=u<1.6: burst(d,x,G,int((u-1)*14)+3,GLOW,5)
def sapping_pulse(d,t,r):
    for i in range(4):
        R=(t*1.5-i*.18)*140
        if R>0:
            for w,c in ((6,a(LEAF,200)),(2,GLOW)):
                d.arc((B[0]-R,B[1]-R*.6,B[0]+R,B[1]+R*.6),90,270,fill=c,width=w)
    for i in range(18):
        u=(t*1.8+r.random())%1
        if t>.4: dot(d,P[0]+(B[0]-P[0])*u,P[1]+(B[1]-P[1])*u+math.sin(u*9+i)*9,2,a((90,200,255),255))
def sweeping_arc(d,t,r):
    ang=300-t*230
    box=(P[0]-48,P[1]-56,P[0]+54,P[1]+30)
    for k,c in enumerate((a(LEAF,90),a(LEAF,170),SAP,GLOW,WHITE)):
        d.arc(box,ang+(4-k)*4,ang+95-k*8,fill=c,width=15-k*3)
    q=math.radians(ang); x=P[0]+3+math.cos(q)*51; y=P[1]-13+math.sin(q)*43
    for s in (-1,1): line(d,[(x,y),(x-9,y+s*10),(x-18,y+s*8)],WOOD,3)
    if .35<t<.75: burst(d,*P,30,WHITE,8)
def venomous_volley(d,t,r):
    for i in range(6):
        u=(t-i*.09)/.45; tx=P[0]-28+i*11
        if 0<u<1:
            for k in range(5):
                v=max(0,u-k*.05); x=B[0]+(tx-B[0])*v; y=B[1]+(G-B[1])*v-math.sin(v*3.14)*(45+i*4)
                dot(d,x,y,5-k,VEN if k else SAP)
        elif u>=1:
            s=min(1,(u-1)*3); d.ellipse((tx-12*s,G-3,tx+12*s,G+4),fill=VEN,outline=INK)
            for k in range(4): dot(d,tx+(k-2)*6*s,G-14*math.sin(min(1,u-1)*3.14)-k,2,SAP)
def soul_flare(d,t,r):
    x,y=P
    if t<.55:
        for i in range(7):
            for k in range(6):
                q=i*.9+t*9-k*.18; R=max(0,(.55-t)*110+k*2)
                dot(d,x+math.cos(q)*R,y+math.sin(q)*R*.6,3-k//2,a(GLOW,255-k*40))
    else:
        u=(t-.55)/.45; w=26*math.sin(min(1,u*1.2)*3.14)+2
        for m,c in ((1,a(LEAF,170)),(.6,SAP),(.25,WHITE)):
            d.rectangle((x-w*m,0,x+w*m,G),fill=c)
        d.ellipse((x-w*1.8,G-6,x+w*1.8,G+7),outline=GLOW,width=2)
def execution_strike(d,t,r):
    x=P[0]; y=12+max(0,t-.4)*360; y=min(G,y)
    if t<.4:
        for k in range(3): d.ellipse((x-20-k*5,6-k,x+20+k*5,18+k),outline=a(GLOW,t*600-k*40))
    poly(d,[(x,y),(x-9,y-22),(x-5,y-70),(x+5,y-70),(x+9,y-22)],WOOD)
    d.line((x,y-66,x,y-6),fill=SAP,width=2)
    for s in (-1,1): line(d,[(x,y-70),(x+s*18,y-76),(x+s*24,y-90)],BARK,4)
    if y>=G: cracks(d,x,int((t-.6)*150),SAP,r); burst(d,x,G,int((t-.6)*80),WHITE,12)
def rending_barrage(d,t,r):
    for i,(sx,dx) in enumerate(((-30,55),(30,-55),(-34,66),(28,-60),(-20,45))):
        u=(t-i*.15)/.18
        if 0<u<1.6:
            for k in (-9,0,9):
                p0=(P[0]+sx+k,P[1]-30); g=min(1,u)
                p1=(p0[0]+dx*g,p0[1]+56*g)
                line(d,[p0,p1],SAP if i%2 else GLOW,max(1,int(4*(1.6-u))))
            if u<1: burst(d,p1[0]-9,p1[1],9,WHITE,6)
def draining_mist(d,t,r):
    for i in range(46):
        ox,oy=r.randint(-38,38),r.randint(-22,18); s=r.randint(4,10)
        x=P[0]+ox+(1-min(1,t*2.2))*(B[0]-P[0])+math.sin(t*6+i)*4
        dot(d,x,P[1]+oy,s*math.sin(min(1,t*1.1)*3.0)+1,a(VEN if i%3 else LEAF,115))
    for i in range(12):
        u=t*2-.8-i*.07
        if 0<u<1:
            x=P[0]+(B[0]-P[0])*u; y=P[1]+(B[1]-P[1])*u-math.sin(u*3.14)*25*(1 if i%2 else -.6)
            poly(d,[(x,y-4),(x+3,y+1),(x,y+3),(x-3,y+1)],(235,70,90,255))
def crushing_impact(d,t,r):
    x=P[0]; y=min(G,-20+t*t*430)
    d.ellipse((x-26*min(1,t*2),G-3,x+26*min(1,t*2),G+4),fill=a(INK,130))
    poly(d,[(x-24,y),(x-19,y-28),(x-3,y-32),(x,y-20),(x+3,y-32),(x+19,y-28),(x+24,y)],STONE)
    for k in (-14,0,13): d.line((x+k,y-24,x+k+4,y-6),fill=SAP,width=2)
    line(d,[(x,y-30),(x+14,y-120)],BARK,16)
    if y>=G:
        u=t-.5; cracks(d,x,int(u*130),GLOW,r)
        d.arc((x-u*190,G-u*50,x+u*190,G+u*50),180,360,fill=WHITE,width=3)
        for i in range(20):
            vx=r.randint(-90,90); vy=r.randint(50,150)
            dot(d,x+vx*u,G-vy*u+220*u*u,r.randint(1,3),STONE)
def world_breaker(d,t,r):
    g=min(1,t*2); x=B[0]-10
    line(d,[(x,G+8),(x,G-60*g)],BARK,int(14*g)+2)
    for s in (-1,1):
        for k,(l,h) in enumerate(((30,72),(46,56),(22,88))):
            line(d,[(x,G-35*g),(x+s*l*g*.6,G-h*g+10),(x+s*l*g,G-h*g)],WOOD,4-k)
            dot(d,x+s*l*g,G-h*g,6*g,LEAF); dot(d,x+s*l*g,G-h*g,2*g,GLOW)
    d.ellipse((x-6*g,G-50*g,x+6*g,G-40*g),fill=WHITE)
    if t>.4:
        u=(t-.4)/.6; cracks(d,int(x),int(u*180),SAP,r)
        for i,px in enumerate((112,88,64,40,18)):
            v=min(1,max(0,u*2.4-i*.3))
            if v>0:
                top=G-v*(70+i*7)
                poly(d,[(px-11,G+6),(px-3,top+20),(px,top),(px+4,top+22),(px+11,G+6)],LEAF)
                d.polygon([(px-4,G+4),(px,top+10),(px+4,G+4)],fill=GLOW)

FX={'root-snare':(root_snare,.7),'sap-lantern':(sap_lantern,.6),
 'custodia-splinter-rain':(splinter_rain,.55),'custodia-sapping-pulse':(sapping_pulse,.45),
 'custodia-sweeping-arc':(sweeping_arc,.5),'custodia-venomous-volley':(venomous_volley,.75),
 'custodia-soul-flare':(soul_flare,.62),'custodia-execution-strike':(execution_strike,.65),
 'custodia-rending-barrage':(rending_barrage,.4),'custodia-draining-mist':(draining_mist,.55),
 'custodia-crushing-impact':(crushing_impact,.55),'custodia-world-breaker':(world_breaker,.7)}
os.makedirs('sprites/boss-fx',exist_ok=True)
for name,(fn,hit) in FX.items():
    sheet=Image.new('RGBA',(W*N,H))
    for f in range(N):
        t=f/(N-1); fade=min(1,(f+1)/3,(N-f)/3)
        im=Image.new('RGBA',(W,H),(4,14,8,int(135*fade)))
        layer=Image.new('RGBA',(W,H)); fn(ImageDraw.Draw(layer),t,random.Random(7))
        im.alpha_composite(layer)
        if 0<=t-hit<.07: im.alpha_composite(Image.new('RGBA',(W,H),(235,255,200,120)))
        if f==N-1: im.putalpha(im.getchannel('A').point(lambda v:v//3))
        sheet.paste(im,(f*W,0))
    sheet.save(f'sprites/boss-fx/{name}.png',optimize=True)
