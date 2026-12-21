"""Lote 4: Viuda de Junco."""
exec(open('scripts/generate_boss_fx_custodia.py').read().split('def root_snare')[0])
REED=(120,140,62,255); TIP=(112,70,40,255); MUD=(52,48,30,255); BOG=(48,92,76,255)
MOON=(214,232,200,255); ROSE=(205,80,150,255); VEIL=(30,24,38,255); PI=math.pi
def reed(d,x,y,h,bend=0,w=2):
    pts=[(x+bend*(k/6)**2,y-h*k/6) for k in range(7)]
    line(d,pts,REED,w)
    ex,ey=pts[-1]; d.ellipse((ex-2,ey-9,ex+2,ey+1),fill=TIP,outline=INK)
def petal(d,x,y,q,l,c=ROSE):
    u,s=math.cos(q),math.sin(q)
    poly(d,[(x,y),(x+u*l*.5-s*3,y+s*l*.5+u*3),(x+u*l,y+s*l),(x+u*l*.5+s*3,y+s*l*.5-u*3)],c)
def ripple(d,x,y,R,c=MOON):
    if R>0: d.ellipse((x-R,y-R*.28,x+R,y+R*.28),outline=c,width=2)
def web(d,x,y,R,c=MOON):
    for i in range(10):
        d.line((x,y,x+math.cos(i*PI/5)*R,y+math.sin(i*PI/5)*R),fill=c)
    for k in (.3,.55,.8,1):
        d.polygon([(x+math.cos(i*PI/5)*R*k,y+math.sin(i*PI/5)*R*k) for i in range(10)],outline=c)

def reed_lash(d,t,r):
    for i in range(3):
        u=(t-i*.2)/.35
        if 0<u<1.3:
            g=min(1,u); y0=30+i*24
            pts=[(B[0]-(B[0]-12)*g*k/12, y0+math.sin(k*.8-u*8)*16*(1-g*.6)) for k in range(13)]
            line(d,pts,REED,4); d.line(pts,fill=MOON,width=1)
            if u>.85: burst(d,P[0],y0,22,WHITE,8)
def mire_lullaby(d,t,r):
    d.ellipse((8,G-10,92,G+16),fill=a(BOG,220),outline=INK)
    for i in range(3): ripple(d,P[0],G+2,((t+i/3)%1)*44)
    for i in range(9):
        u=(t*1.3+i/9)%1; x=B[0]-u*128; y=42+math.sin(u*11+i)*22
        dot(d,x,y,3,MOON); d.line((x+3,y,x+3,y-12,x+8,y-9),fill=MOON,width=2)
    for i in range(10): reed(d,10+i*9,G+8,min(1,t*2)*(12+i%3*6),math.sin(t*7+i)*7,1)
def splinter_rain(d,t,r):
    for i in range(34):
        x=r.randint(4,112); u=(t-r.random()*.65)/.28; y=-14+u*(G+14)
        if 0<u<1: d.line((x,y-16,x,y),fill=REED,width=2); poly(d,[(x-2,y),(x+2,y),(x,y+6)],TIP)
        elif 1<=u<1.8: ripple(d,x,G,(u-1)*16)
def sapping_pulse(d,t,r):
    dot(d,B[0],22,15,MOON); dot(d,B[0]-6,18,13,a(VEIL,255))
    for i in range(4): ripple(d,P[0],P[1]+18-i*12,(t*2-.3-i*.2)*42,ROSE)
    for i in range(20):
        u=(t*1.5+i/20)%1
        if t>.3: dot(d,P[0]+(B[0]-P[0])*u,P[1]+(22-P[1])*u+math.sin(u*8+i)*6,2,MOON if i%2 else ROSE)
def sweeping_arc(d,t,r):
    g=min(1,t*1.5); x=125-g*125
    for i in range(14):
        rx=x+i*5+r.randint(-3,3)
        reed(d,rx,G+6,(34+r.randint(0,32))*math.sin(PI*min(1,t*1.1+.05)),-22,2)
    d.arc((x-18,18,x+50,G+22),130,250,fill=MOON,width=5)
    if .5<t<.85: burst(d,*P,30,WHITE,10)
def venomous_volley(d,t,r):
    for i in range(5):
        u=(t-i*.1)/.45; tx=P[0]-24+i*12; ty=P[1]+(i%2)*14
        if 0<u<1:
            x=B[0]+(tx-B[0])*u; y=B[1]+(ty-B[1])*u-math.sin(u*PI)*(30-i*9)
            for k in (-1,1):
                for j in (-5,0,5): line(d,[(x,y),(x+k*5,y+j-3),(x+k*9,y+j+2)],VEIL,1)
            dot(d,x,y,5,ROSE); dot(d,x-2,y-1,1,WHITE)
        elif 1<=u:
            s=min(1,(u-1)*4)
            for k in range(7): dot(d,tx+math.cos(k)*11*s,ty+math.sin(k*2.3)*8*s,max(0,3-(u-1)*3),REED)
def soul_flare(d,t,r):
    x,y=P; g=min(1,t*1.8)
    for k,(n,l,c) in enumerate(((10,42,BOG),(8,32,ROSE),(6,20,MOON))):
        for i in range(n): petal(d,x,y+10,PI+i*PI/(n-1) if t<.55 else i*2*PI/n+t*3,l*g,c)
    if t>.55:
        u=(t-.55)/.45; dot(d,x,y,22*(1-u),WHITE)
        for i in range(24): petal(d,x+math.cos(i)*u*80,y+math.sin(i*1.7)*u*55,i+u*9,8)
def execution_strike(d,t,r):
    x=P[0]; open_=30 if t<.55 else max(0,30-(t-.55)*300)
    for s in (-1,1):
        px,py=x+s*open_,P[1]-18
        poly(d,[(px,py+34),(px+s*9,py),(px+s*30,py-26),(px+s*18,py+2),(px+s*7,py+34)],MOON)
        line(d,[(px+s*24,py-20),(x-s*30,G+4)],VEIL,3)
    if t>=.65: burst(d,x,P[1],int((t-.65)*150),ROSE,12); d.line((x,0,x,H),fill=WHITE,width=2)
def rending_barrage(d,t,r):
    for i in range(14):
        u=(t-i*.055)/.14
        if 0<u<1.6:
            tx=P[0]+r.randint(-20,20); ty=P[1]+r.randint(-20,18); q=r.random()*6.283
            k=70*(1-min(1,u)); h=(tx+math.cos(q)*k,ty+math.sin(q)*k)
            line(d,[h,(h[0]+math.cos(q)*20,h[1]+math.sin(q)*20)],MOON if i%2 else REED,2)
            if u>1: burst(d,tx,ty,8,ROSE,4)
def draining_mist(d,t,r):
    x,y=P
    if t>.1:
        for i in range(44):
            u=(t*.9+r.random())%1
            dot(d,r.randint(0,130)+math.sin(t*5+i)*7,G-u*34+r.randint(-6,8),r.randint(3,8),a(BOG,120))
    for i in range(7):
        u=(t*1.6+i/7)%1
        q=i*.9
        line(d,[(x+math.cos(q)*30,G),(x+math.cos(q)*16,y+8),(x,y)],VEIL,2)
        if t>.35: dot(d,x+(B[0]-x)*u,y+(B[1]-y)*u-math.sin(u*PI)*22,3,ROSE)
def crushing_impact(d,t,r):
    x=P[0]; y=min(G-18,-30+t*t*400); s=18
    for k in (-1,1):
        for i in range(4):
            line(d,[(x+k*8,y),(x+k*(22+i*7),y-22+i*5),(x+k*(30+i*10),min(G+4,y+8+i*5))],VEIL,3)
    d.ellipse((x-s,y-s,x+s,y+s),fill=VEIL,outline=INK)
    poly(d,[(x-6,y-8),(x+6,y-8),(x-6,y+8),(x+6,y+8)],ROSE)
    if y>=G-18:
        u=t-.5; cracks(d,x,int(u*130),ROSE,r)
        for i in range(3): ripple(d,x,G,(u*2-i*.2)*85)
def world_breaker(d,t,r):
    g=min(1,t*2); dot(d,96,30,26*g,MOON); dot(d,96,30,20*g,(240,250,225,255))
    poly(d,[(96-18*g,G),(96-9*g,40),(96,30),(96+9*g,40),(96+18*g,G)],VEIL)
    for s in (-3,3): dot(d,96+s,38,1,ROSE)
    if t>.3: web(d,P[0],P[1],min(1,(t-.3)*2.5)*52)
    if t>.6:
        u=(t-.6)/.4
        for i in range(17): reed(d,i*12,G+18,min(1,u*2.5-i%4*.15)*(50+i*13%45),math.sin(i)*14,3)
        burst(d,*P,int(u*110),ROSE,18)

FX={'reed-lash':(reed_lash,.5),'mire-lullaby':(mire_lullaby,.6),'viuda-splinter-rain':(splinter_rain,.55),
 'viuda-sapping-pulse':(sapping_pulse,.5),'viuda-sweeping-arc':(sweeping_arc,.6),'viuda-venomous-volley':(venomous_volley,.6),
 'viuda-soul-flare':(soul_flare,.55),'viuda-execution-strike':(execution_strike,.65),'viuda-rending-barrage':(rending_barrage,.7),
 'viuda-draining-mist':(draining_mist,.5),'viuda-crushing-impact':(crushing_impact,.55),'viuda-world-breaker':(world_breaker,.65)}
for name,(fn,hit) in FX.items():
    sheet=Image.new('RGBA',(W*N,H))
    for f in range(N):
        t=f/(N-1); im=Image.new('RGBA',(W,H),(6,16,14,int(145*min(1,(f+1)/3,(N-f)/3))))
        layer=Image.new('RGBA',(W,H)); fn(ImageDraw.Draw(layer),t,random.Random(7)); im.alpha_composite(layer)
        if 0<=t-hit<.07: im.alpha_composite(Image.new('RGBA',(W,H),(225,255,215,120)))
        sheet.paste(im,(f*W,0))
    sheet.save(f'sprites/boss-fx/{name}.png',optimize=True)
