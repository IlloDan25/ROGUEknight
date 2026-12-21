"""Lote 7: Farolero de los Rostros Perdidos."""
exec(open('scripts/generate_boss_fx_custodia.py').read().split('def root_snare')[0])
IRON=(52,60,78,255); ICE=(150,215,255,255); DEEP=(45,100,190,255); SNOW=(235,248,255,255); FL=(80,190,255,255); PI=math.pi
def lantern(d,x,y,s,f=0):
    poly(d,[(x-7*s,y-8*s),(x,y-14*s),(x+7*s,y-8*s)],IRON)
    d.rectangle((x-6*s,y-8*s,x+6*s,y+8*s),fill=DEEP,outline=INK)
    poly(d,[(x,y-(7+math.sin(f)*2)*s),(x+4*s,y+2*s),(x,y+6*s),(x-4*s,y+2*s)],FL)
    dot(d,x,y+2*s,2*s,SNOW)
    for k in (-6,6): d.line((x+k*s,y-8*s,x+k*s,y+8*s),fill=IRON,width=max(1,int(s*1.6)))
    d.rectangle((x-8*s,y+8*s,x+8*s,y+11*s),fill=IRON,outline=INK)
def mask(d,x,y,s,scream=1):
    d.ellipse((x-6*s,y-8*s,x+6*s,y+8*s),fill=SNOW,outline=DEEP)
    for k in (-2.5,2.5): dot(d,x+k*s,y-2*s,1.5*s,INK)
    d.ellipse((x-2*s,y+2*s,x+2*s,y+(3+3*scream)*s),fill=INK)
def spike(d,x,y,h,w=5):
    poly(d,[(x-w,y),(x,y-h),(x+w,y)],ICE); d.line((x,y-h+2,x-w*.4,y-1),fill=SNOW)
def flake(d,x,y,R,c=SNOW):
    for i in range(6): d.line((x,y,x+math.cos(i*PI/3)*R,y+math.sin(i*PI/3)*R),fill=c)

def wick(d,t,r):
    lantern(d,B[0]-6,34,1.8,t*30); x,y=P
    for i in range(14):
        u=(t*1.6+i/14)%1
        dot(d,x+(B[0]-6-x)*u,y+(34-y)*u+math.sin(u*9+i)*9,3-u*2,(220,60,80,255) if i%2 else FL)
    d.line([(B[0]-6-(B[0]-6-x)*min(1,t*2)*k/12, 34+(y-34)*min(1,t*2)*k/12+math.sin(k+t*15)*4) for k in range(13)],fill=FL,width=3)
    if t>.6: flake(d,x,y,(t-.6)*70)
def snow_of_faces(d,t,r):
    for i in range(70):
        x=(r.randint(0,230)-t*150)%200; y=(r.randint(0,108)+t*80)%108; flake(d,x,y,r.randint(1,3))
    for i in range(7):
        u=t*1.7-i*.12
        if 0<u<1: mask(d,180-u*170,20+i*11+math.sin(u*8+i)*9,1+(i%3)*.3,abs(math.sin(u*9)))
    if t>.65: burst(d,*P,int((t-.65)*100),ICE,12)
def splinter_rain(d,t,r):
    for i in range(30):
        x=r.randint(8,112); u=(t-r.random()*.6)/.3
        if 0<u<1: y=u*G; poly(d,[(x-3,y-14),(x+3,y-14),(x,y+3)],ICE if i%3 else SNOW)
        elif 1<=u<2: spike(d,x,G+3,8*(2-u),3)
def sapping_pulse(d,t,r):
    lantern(d,B[0],40,1.3,t*25)
    for i in range(5):
        u=t*1.6-i*.17
        if 0<u<1:
            R=u*130
            d.pieslice((B[0]-R,40-R*.5,B[0]+R,40+R*.5),150,210,outline=(ICE,SNOW)[i%2])
    if t>.45:
        for i in range(12):
            u=(t*1.8+i/12)%1; flake(d,P[0]+(B[0]-P[0])*u,P[1]+(40-P[1])*u+math.sin(u*7+i)*11,3,FL)
def sweeping_arc(d,t,r):
    q=-PI*.05+min(1,t*1.4)*PI*1.1; x=96+math.cos(q)*66; y=14+math.sin(q)*62
    d.line((96,0,x,y),fill=IRON,width=2)
    d.polygon([(x,y),(x+math.cos(q+.35)*90,y+math.sin(q+.35)*90),(x+math.cos(q-.35)*90,y+math.sin(q-.35)*90)],fill=a(FL,130))
    lantern(d,x,y,1.5,t*30)
    for i in range(1,8): flake(d,96+math.cos(q-i*.14)*66,14+math.sin(q-i*.14)*62,6-i*.6,ICE)
def venomous_volley(d,t,r):
    for i in range(6):
        u=(t-i*.09)/.4; ty=P[1]-24+i*10
        if 0<u<1:
            x=B[0]+(P[0]-B[0])*u; y=B[1]+(ty-B[1])*u+math.sin(u*PI*3+i)*12*(1-u)
            for k in range(1,6): dot(d,x+k*6,y,5-k*.8,a(DEEP,220-k*30))
            mask(d,x,y,.8)
        elif 1<=u<1.9: flake(d,P[0],ty,(u-1)*16,ICE); dot(d,P[0],ty,max(0,6-(u-1)*8),SNOW)
def soul_flare(d,t,r):
    x,y=P; g=min(1,t*1.7)
    for i in range(6):
        q=i*PI/3+t*4; lantern(d,x+math.cos(q)*(58-36*g),y+math.sin(q)*(40-22*g),.6,t*30+i)
    if t>.6:
        u=(t-.6)/.4
        for i in range(9):
            h=(30+r.randint(0,35))*math.sin(min(1,u*1.3)*PI); spike(d,x-24+i*6,y+18,h*(1.6 if i==4 else 1),7)
def execution_strike(d,t,r):
    x=P[0]; y=min(G-12,8+max(0,t-.45)*380)
    d.polygon([(x,0),(x-28,G+4),(x+28,G+4)],fill=a(FL,int(min(1,t*3)*75)))
    d.line((x,0,x,y-28),fill=IRON,width=2); lantern(d,x,y,2.4 if t>.45 else 1.2+t*2.6,t*30)
    if y>=G-12: cracks(d,x,int((t-.66)*200),ICE,r); burst(d,x,G-8,int((t-.66)*130),SNOW,14)
def rending_barrage(d,t,r):
    for i in range(7):
        u=(t-i*.11)/.18
        if 0<u<1.5:
            x=P[0]-26+(i*23)%52; h=(30+r.randint(0,26))*min(1,u*1.5)
            spike(d,x,G+6,h,8)
            d.line((x-20,G-h+8,x+20,G-h-10),fill=WHITE,width=max(1,int(4*(1.5-u))))
def draining_mist(d,t,r):
    for i in range(40):
        x=r.randint(0,130); y=r.randint(40,100)
        dot(d,x+math.sin(t*6+i)*10,y,r.randint(4,11),a(ICE if i%3 else DEEP,int(85*min(1,t*3))))
    for i in range(5):
        u=(t*1.3+i/5)%1
        mask(d,P[0]+(B[0]-P[0])*u,P[1]-14+i*7+(B[1]-P[1])*u,1-u*.4,.3)
def crushing_impact(d,t,r):
    x=P[0]; y=min(G,-30+t*t*430)
    poly(d,[(x-26,y-12),(x-18,y-40),(x+4,y-46),(x+26,y-30),(x+22,y-4),(x,y),(x-18,y-2)],ICE)
    mask(d,x,y-23,2.2,1)
    if y>=G:
        u=t-.52; cracks(d,x,int(u*130),SNOW,r)
        for k in range(-5,6): spike(d,x+k*u*150/5*1.0,G+6,max(0,26-abs(k)*3)*min(1,u*6),4) if k else None
def world_breaker(d,t,r):
    g=min(1,t*2); lantern(d,96,70-g*30,1+g*2.4,t*30)
    for i in range(10):
        q=i*PI/5+t*3; mask(d,96+math.cos(q)*76*g,42+math.sin(q)*34*g,.9,abs(math.sin(t*12+i)))
    if t>.55:
        u=(t-.55)/.45
        for i in range(3): flake(d,96,42,u*(190-i*40),(SNOW,ICE,FL)[i])
        for x in range(4,192,14): spike(d,x,H+2,min(1,u*2)*(24+(x*7)%42),8)

FX={'wick-of-the-drowned':(wick,.6),'snow-of-faces':(snow_of_faces,.65),'farolero-splinter-rain':(splinter_rain,.55),
 'farolero-sapping-pulse':(sapping_pulse,.45),'farolero-sweeping-arc':(sweeping_arc,.5),'farolero-venomous-volley':(venomous_volley,.65),
 'farolero-soul-flare':(soul_flare,.65),'farolero-execution-strike':(execution_strike,.66),'farolero-rending-barrage':(rending_barrage,.7),
 'farolero-draining-mist':(draining_mist,.5),'farolero-crushing-impact':(crushing_impact,.55),'farolero-world-breaker':(world_breaker,.55)}
for name,(fn,hit) in FX.items():
    sheet=Image.new('RGBA',(W*N,H))
    for f in range(N):
        t=f/(N-1); im=Image.new('RGBA',(W,H),(4,12,30,int(150*min(1,(f+1)/3,(N-f)/3))))
        layer=Image.new('RGBA',(W,H)); fn(ImageDraw.Draw(layer),t,random.Random(7)); im.alpha_composite(layer)
        if 0<=t-hit<.07: im.alpha_composite(Image.new('RGBA',(W,H),(215,240,255,125)))
        sheet.paste(im,(f*W,0))
    sheet.save(f'sprites/boss-fx/{name}.png',optimize=True)
