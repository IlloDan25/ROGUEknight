"""Lote 8: Reina del Sol Calcinado. 24 frames, resplandor, brasas y bandas de cine."""
exec(open('scripts/generate_boss_fx_custodia.py').read().split('def root_snare')[0])
from PIL import ImageFilter
N=24; PI=math.pi
CHAR=(46,22,20,255); RED=(190,38,30,255); ORG=(255,124,30,255); GOLD=(255,204,66,255); HOT=(255,246,200,255); STL=(120,96,90,255)
def cl(v): return max(0,min(1,v))
def flame(d,x,y,h,w,ph=0):
    for k,c in ((1,RED),(.68,ORG),(.4,GOLD),(.18,HOT)):
        s=math.sin(ph)*w*.6
        d.polygon([(x-w*k,y),(x-w*k*.6,y-h*k*.45),(x+s,y-h*k),(x+w*k*.5,y-h*k*.55),(x+w*k,y)],fill=c)
def sun(d,x,y,R,t,eclipse=0):
    for i in range(16):
        q=i*PI/8+t*3; L=R*(1.9 if i%2 else 1.5)
        d.polygon([(x+math.cos(q-.13)*R,y+math.sin(q-.13)*R),(x+math.cos(q)*L,y+math.sin(q)*L),(x+math.cos(q+.13)*R,y+math.sin(q+.13)*R)],fill=ORG)
    dot(d,x,y,R*1.12,GOLD)
    if eclipse: dot(d,x+R*.16*eclipse,y,R,CHAR)
    else: dot(d,x,y,R*.8,HOT)
def crescent(d,x,y,R,a0,a1,th):
    for k,c in ((1,RED),(.72,ORG),(.44,GOLD),(.18,HOT)):
        d.arc((x-R,y-R,x+R,y+R),a0,a1,fill=c,width=max(1,int(th*k)))
def axe(d,x,y,q,s=1):
    u,v=math.cos(q),math.sin(q)
    R=lambda a_,b: (x+(a_*u-b*v)*s,y+(a_*v+b*u)*s)
    line(d,[R(-46,0),R(8,0)],CHAR,3)
    for m in (-1,1): poly(d,[R(-6,m*3),R(-14,m*19),R(2,m*24),R(16,m*16),R(9,m*3)],STL); d.line([R(-13,m*19),R(2,m*23),R(15,m*16)],fill=GOLD,width=2)
    poly(d,[R(8,-3),R(20,0),R(8,3)],GOLD)

def eclipse_cleave(d,t,r):
    if t<.5:
        g=t/.5; sun(d,96,30,6+g*20,t,g*1.0 if g>.4 else 0); axe(d,P[0]+44,26,-2.2-g*.5,.7+g*.4)
    else:
        u=cl((t-.5)/.16); v=cl((t-.66)/.34); sun(d,96,30,26*(1-v),t,1)
        crescent(d,P[0]+18,P[1]-6,56,150,150+u*170,18*(1-v)+2)
        axe(d,P[0]+18+math.cos(math.radians(150+u*170))*48,P[1]-6+math.sin(math.radians(150+u*170))*48,math.radians(150+u*170),.8)
        if u>=1:
            d.line((0,104,W,8),fill=HOT,width=int(10*(1-v))+1)
            for i in range(12): flame(d,i*17+4,104-i*8.5,34*math.sin(PI*v),6,i+t*20)
def noon_crown(d,t,r):
    g=cl(t*2.2); y=34-g*14
    for i in range(9):
        q=PI+i*PI/8; x=P[0]+math.cos(q)*40; yy=y+math.sin(q)*10+10
        poly(d,[(x-5,yy),(x,yy-(12+10*(i%2==0))*g),(x+5,yy)],GOLD)
    d.ellipse((P[0]-42,y-8,P[0]+42,y+14),outline=GOLD,width=3)
    for i in range(44):
        u=(t-.3-r.random()*.5)/.2; x=P[0]+r.randint(-46,46)
        if 0<u<1: yy=y+u*(G-y); d.line((x,yy-12,x,yy),fill=ORG,width=2); dot(d,x,yy,2,HOT)
        elif 1<=u<2.4: flame(d,x,G+3,14*(2.4-u),4,u*9+i)
def splinter_rain(d,t,r):
    for i in range(30):
        u=(t-r.random()*.62)/.26; tx=r.randint(8,112)
        if 0<u<1:
            x=tx+(1-u)*60; y=u*G-4
            d.line((x+18,y-22,x,y),fill=ORG,width=3); poly(d,[(x-3,y+4),(x+1,y-6),(x+6,y-2)],HOT)
        elif 1<=u<1.7: burst(d,tx,G,int((u-1)*18)+3,GOLD,6)
def sapping_pulse(d,t,r):
    sun(d,B[0],40,13+math.sin(t*20)*2,t,1)
    for i in range(4):
        R=(t*1.6-i*.2)*130
        if R>0: crescent(d,B[0],40,R,110,250,6)
    for i in range(20):
        u=(t*1.7+i/20)%1
        if t>.4: flame(d,P[0]+(B[0]-P[0])*u,P[1]+(40-P[1])*u+math.sin(u*8+i)*14,9*(1-u)+3,3,i+t*25)
def sweeping_arc(d,t,r):
    u=cl((t-.2)/.4); x=170-u*170
    for i in range(16):
        fx=x+i*9
        if fx<172 and t>.2: flame(d,fx,G+8,(46-i*2)*math.sin(PI*cl((t-.2)*1.3)),7,i+t*22)
    axe(d,x,P[1]+4,PI+.2,.9); crescent(d,x+30,P[1]-4,34,110,250,9)
    if .45<t<.75: burst(d,*P,36,HOT,14)
def venomous_volley(d,t,r):
    for i in range(7):
        s=i*.07; u=(t-s)/.4; ty=P[1]-30+i*9; arch=(i-3)*14
        if 0<u<1:
            for k in range(9):
                v=cl(u-k*.035); x=B[0]+(P[0]-B[0])*v; y=B[1]+(ty-B[1])*v-math.sin(v*PI)*arch
                dot(d,x,y,6-k*.65,(HOT,GOLD,ORG,RED)[min(3,k//2)])
        elif 1<=u<1.7: burst(d,P[0],ty,int((u-1)*30)+5,GOLD,8)
def soul_flare(d,t,r):
    x,y=P
    if t<.6:
        g=t/.6
        for i in range(22):
            q=i*2.4+g*7; R=(1-g)*75+10; flame(d,x+math.cos(q)*R,y+math.sin(q)*R*.6,10,3,i)
        sun(d,x,y,3+g*9,t)
    else:
        u=(t-.6)/.4; sun(d,x,y,42*math.sin(PI*cl(u*.85+.1)),t)
        d.ellipse((x-u*120,y-u*60,x+u*120,y+u*60),outline=HOT,width=3)
def execution_strike(d,t,r):
    x=P[0]; y=-10 if t<.5 else min(G-8,-10+(t-.5)*520)
    if t<.5: sun(d,x,22,8+t*30,t,t*2); axe(d,x,26,PI/2,.5+t)
    else:
        axe(d,x,y,PI/2,1.3); d.line((x,0,x,max(0,y-50)),fill=HOT,width=5)
    if t>.66:
        u=(t-.66)/.34; cracks(d,x,int(u*110),ORG,r)
        for s in (-1,1):
            for i in range(6): flame(d,x+s*(i*15+u*20),G+6,cl(u*3-i*.25)*(52-i*6),6,i+t*20)
def rending_barrage(d,t,r):
    qs=(.6,2.5,-.3,3.5,1.2,2.0)
    for i,q in enumerate(qs):
        u=(t-i*.09)/.14
        if u>0:
            g=cl(u); u_,v=math.cos(q),math.sin(q); x,y=P[0]+(i%3-1)*6,P[1]+(i%2)*6-3
            p0=(x-u_*48,y-v*48); p1=(p0[0]+u_*96*g,p0[1]+v*96*g); w=max(1,int(7*(2-u)))
            d.line((p0,p1),fill=ORG,width=w); d.line((p0,p1),fill=HOT,width=max(1,w//3))
    if t>.68: u=(t-.68)/.32; sun(d,*P,22*(1-u),t); burst(d,*P,int(u*90),GOLD,18)
def draining_mist(d,t,r):
    h=cl(t*2)
    for i in range(60):
        x=r.randint(0,130); u=(t*.9+r.random())%1
        dot(d,x+math.sin(t*7+i)*7,G+6-u*60*h,r.randint(2,7)*(1-u)+1,a((90,60,56,255) if i%3 else RED,150))
    for i in range(8):
        u=(t*1.5+i/8)%1
        if t>.35:
            x=P[0]+(B[0]-P[0])*u; y=P[1]+(B[1]-P[1])*u+math.sin(u*PI*2+i)*16
            for s in (-1,1): poly(d,[(x,y),(x+s*7,y-5),(x+s*5,y+1)],ORG)
            dot(d,x,y,2,HOT)
def crushing_impact(d,t,r):
    x=P[0]; k=cl(t/.55); y=-30+k*k*(G+22); R=12+k*14
    for i in range(1,8 if t<.6 else 1): dot(d,x+i*9*(1-k*.3),y-i*13,max(1,R-i*2.4),(ORG if i<4 else RED))
    if t<.57: dot(d,x,y,R+3,ORG); dot(d,x,y,R,CHAR); cracks(d,x,0,GOLD,r); burst(d,x,y,int(R*.8),GOLD,7)
    else:
        u=(t-.57)/.43; d.ellipse((x-u*130,G-u*48,x+u*130,G+u*24),outline=HOT,width=4)
        for i in range(9): flame(d,x+(i-4)*u*26,G+5,(1-u)*(64-abs(i-4)*10),9,i+t*19)
        cracks(d,x,int(u*140),GOLD,r)
def world_breaker(d,t,r):
    g=cl(t/.45); v=cl((t-.6)/.4); y=36-(1-g)*20+v*30
    sun(d,96,y,10+g*30,t,g*1.0 if t<.55 else 0)
    if .4<t<.66:
        for i in range(12): d.line((96,y,i*18,G+10),fill=GOLD,width=2)
    if t>.6:
        for m,c in ((1,RED),(.75,ORG),(.5,GOLD),(.25,HOT)):
            R=v*190*m; d.ellipse((96-R,G-R*.7,96+R,G+R*.7),fill=a(c,255*(1-v*.55)))
        for i in range(15): flame(d,i*14,H+4,math.sin(PI*v)*(40+i*17%48),9,i+t*24)

FX={'eclipse-cleave':(eclipse_cleave,.66),'noon-crown':(noon_crown,.55),'reina-brasa-splinter-rain':(splinter_rain,.55),
 'reina-brasa-sapping-pulse':(sapping_pulse,.5),'reina-brasa-sweeping-arc':(sweeping_arc,.55),'reina-brasa-venomous-volley':(venomous_volley,.6),
 'reina-brasa-soul-flare':(soul_flare,.6),'reina-brasa-execution-strike':(execution_strike,.66),'reina-brasa-rending-barrage':(rending_barrage,.68),
 'reina-brasa-draining-mist':(draining_mist,.5),'reina-brasa-crushing-impact':(crushing_impact,.57),'reina-brasa-world-breaker':(world_breaker,.6)}
for name,(fn,hit) in FX.items():
    sheet=Image.new('RGBA',(W*N,H))
    for f in range(N):
        t=f/(N-1); fade=min(1,(f+1)/3,(N-f)/3); r=random.Random(7)
        im=Image.new('RGBA',(W,H),(26,6,4,int(165*fade)))
        layer=Image.new('RGBA',(W,H)); fn(ImageDraw.Draw(layer),t,r)
        glow=Image.new('RGBA',(W,H),ORG); glow.putalpha(layer.getchannel('A').filter(ImageFilter.MaxFilter(7)).point(lambda v:v*65//255))
        im.alpha_composite(glow); im.alpha_composite(layer)
        d=ImageDraw.Draw(im); e=random.Random(3)
        for i in range(34):
            x=e.randint(0,W); y=(e.randint(0,H)-t*e.randint(40,130))%H
            d.point((x+math.sin(t*9+i)*3,y),fill=a(GOLD,255*fade))
        if 0<=t-hit<.09: im.alpha_composite(Image.new('RGBA',(W,H),(255,236,180,int(190-1500*(t-hit)))))
        if abs(t-hit)<.14:
            for yy in (0,H-8): d.rectangle((0,yy,W,yy+7),fill=(8,2,2,255))
        sheet.paste(im,(f*W,0))
    sheet.save(f'sprites/boss-fx/{name}.png',optimize=True)
