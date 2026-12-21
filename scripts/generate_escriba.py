"""Lote 5: Escriba del Último Aliento."""
exec(open('scripts/generate_boss_fx_custodia.py').read().split('def root_snare')[0])
BLK=(12,10,22,255); BLUE=(70,80,190,255); PAP=(226,208,164,255); RED=(200,40,48,255); AU=(230,180,80,255); PI=math.pi
def rune(d,x,y,s,i,c=AU):
    q=random.Random(i); pts=[(x+q.choice((-s,0,s)),y+q.choice((-s,0,s))) for _ in range(5)]
    d.line(pts,fill=c,width=1)
def quill(d,x,y,q,l,c=PAP):
    u,s=math.cos(q),math.sin(q); e=(x-u*l,y-s*l)
    poly(d,[(x-u*l*.25,y-s*l*.25),(x-u*l*.6-s*l*.18,y-s*l*.6+u*l*.18),e,(x-u*l*.7+s*l*.14,y-s*l*.7-u*l*.14)],c)
    d.line((x,y,e[0],e[1]),fill=AU)
def page(d,x,y,w,h,q=0):
    u,s=math.cos(q),math.sin(q)
    poly(d,[(x+i*u-j*s,y+i*s+j*u) for i,j in ((-w,-h),(w,-h),(w,h),(-w,h))],PAP)
    for j in range(-h+3,h-1,4): d.line((x-(w-2)*u-j*s,y-(w-2)*s+j*u,x+(w-3)*u-j*s,y+(w-3)*s+j*u),fill=BLK)
def splat(d,x,y,R,r,c=BLK):
    dot(d,x,y,R*.55,c)
    for i in range(11):
        q=r.random()*6.283; k=R*(.6+r.random()*.7); dot(d,x+math.cos(q)*k,y+math.sin(q)*k*.7,max(1,R*.14),c)

def ink_edict(d,t,r):
    x=P[0]; h=int(min(1,t*2.5)*40)+2
    page(d,x,6+h,30,h)
    for s in (6,6+h*2): d.rectangle((x-34,s-3,x+34,s+2),fill=TIP if False else (120,76,40,255),outline=INK)
    if t>.5:
        u=min(1,(t-.5)*5); y=-20+u*(P[1]+14)
        dot(d,x,y,17,RED); dot(d,x,y,11,(150,20,34,255)); rune(d,x,y,6,3,PAP)
        if u>=1: splat(d,x,P[1]+4,(t-.7)*60,r,a(RED,200)); burst(d,x,y,int(18+(t-.7)*90),AU,12)
def last_quill(d,t,r):
    if t<.45: quill(d,B[0]-10,22+math.sin(t*20)*3,PI*.85,20+t*70)
    else:
        u=min(1,(t-.45)*4); x=B[0]-10+(P[0]-B[0]+10)*u; y=22+(P[1]-22)*u
        d.line((B[0]-10,22,x,y),fill=BLUE,width=9); d.line((B[0]-10,22,x,y),fill=WHITE,width=2)
        quill(d,x,y,math.atan2(P[1]-22,P[0]-B[0]+10),52)
        if u>=1: splat(d,*P,(t-.7)*80,r); burst(d,*P,int((t-.65)*110),WHITE,10)
def splinter_rain(d,t,r):
    for i in range(28):
        x=r.randint(6,110); u=(t-r.random()*.6)/.32
        if 0<u<1: quill(d,x,u*G,PI/2+math.sin(i+u*5)*.25,15,PAP if i%4 else RED)
        elif u>=1: splat(d,x,G,min(5,(u-1)*9),random.Random(i))
def sapping_pulse(d,t,r):
    for j in range(3):
        R=(t*1.7-j*.3)*55
        if R>0:
            for i in range(14):
                q=i*PI/7+t*3*(1 if j%2 else -1); rune(d,P[0]+math.cos(q)*R,P[1]+math.sin(q)*R*.65,3,i+j,(AU,PAP,BLUE)[j])
    for i in range(12):
        u=(t*1.6+i/12)%1
        if t>.45: rune(d,P[0]+(B[0]-P[0])*u,P[1]+(B[1]-P[1])*u+math.sin(u*9+i)*10,3,i,WHITE)
def sweeping_arc(d,t,r):
    g=min(1,t*1.4); n=int(g*30)
    pts=[(130-i*4.5,P[1]+math.sin(i/29*PI*1.6)*24-8) for i in range(n+1)]
    if len(pts)>1:
        for c,w in ((BLK,17),(BLUE,8),(PAP,2)): d.line(pts,fill=c,width=w,joint='curve')
        quill(d,*pts[-1],PI*.8,34)
        for x,y in pts[::3]: splat(d,x,y+12+t*14,3,r)
def venomous_volley(d,t,r):
    for i in range(6):
        u=(t-i*.09)/.4; ty=P[1]-22+i*9
        if 0<u<1:
            x=B[0]+(P[0]-B[0])*u; y=B[1]+(ty-B[1])*u-math.sin(u*PI)*(24 if i%2 else -12)
            poly(d,[(x-4,y-3),(x+1,y-4),(x+1,y-7),(x+6,y-7),(x+6,y+4),(x-4,y+4)],BLUE); d.point((x,y),fill=WHITE)
        elif u>=1: splat(d,P[0]-10+i*4,ty,min(11,(u-1)*30),random.Random(i))
def soul_flare(d,t,r):
    x,y=P; g=min(1,t*1.8)
    for i in range(16):
        q=i*PI/8+t*7; k=14+(1-g)*60
        page(d,x+math.cos(q)*k,y+math.sin(q)*k*(.5+g*.6),4,6,q)
    if t>.6:
        u=(t-.6)/.4; dot(d,x,y,30*(1-u)+2,PAP); burst(d,x,y,int(20+u*70),AU,18)
def execution_strike(d,t,r):
    x=P[0]; y=min(G,max(0,t-.45)*380)
    if t>.12:
        g=min(1,(t-.12)*4); d.line((x-40*g,P[1]+2,x+40*g,P[1]-4),fill=RED,width=4)
    quill(d,x,y if t>.45 else 30,PI/2,70,BLK)
    if y>=G: d.line((x,0,x,G),fill=WHITE,width=3); splat(d,x,G,(t-.68)*75,r,RED); cracks(d,x,int((t-.68)*180),AU,r)
def rending_barrage(d,t,r):
    for i in range(9):
        u=(t-i*.08)/.12
        if u>0:
            y=P[1]-28+i*7; x0=P[0]-30+r.randint(-6,6); x1=x0+62*min(1,u)
            d.line((x0,y+r.randint(-7,7),x1,y),fill=RED,width=3 if u<2 else 1)
            if u<1: quill(d,x1,y,0,20)
def draining_mist(d,t,r):
    h=min(1,t*2)*34
    d.polygon([(0,H)]+[(x,G+10-h+math.sin(x/8+t*11)*5) for x in range(0,125,5)]+[(122,H)],fill=a(BLK,225))
    for i in range(7):
        x=12+i*12; y=G+8-h-((t*2+i*.29)%1)*30
        dot(d,x,y,3,BLK); rune(d,x,y-8,3,i,BLUE)
    for i in range(10):
        u=(t*1.6+i/10)%1
        if t>.4: dot(d,P[0]+(B[0]-P[0])*u,G-h+(B[1]-G+h)*u,3-u*2,BLUE)
def crushing_impact(d,t,r):
    x=P[0]; y=min(G,-30+t*t*450)
    for j,c in enumerate(((120,40,44,255),(48,62,110,255),(70,44,90,255))):
        by=y-j*17; o=(j%2)*8-4
        poly(d,[(x-28+o,by-15),(x+28+o,by-15),(x+28+o,by),(x-28+o,by)],c)
        d.rectangle((x-24+o,by-12,x+26+o,by-3),fill=PAP); d.line((x-28+o,by-8,x+28+o,by-8),fill=c)
    if y>=G:
        u=t-.52
        for i in range(16): page(d,x+r.randint(-110,110)*u,G-r.randint(40,150)*u+160*u*u,3,4,i+u*9)
        cracks(d,x,int(u*130),AU,r)
def world_breaker(d,t,r):
    g=min(1,t*2); x=P[0]+24
    for s in (-1,1):
        poly(d,[(96,96),(96+s*80*g,86),(96+s*80*g,34),(96,46)],PAP)
        for i in range(1,9): d.line((96+s*8*g,44+i*5,96+s*72*g,36+i*6),fill=BLK)
    if t>.35:
        for i in range(30):
            u=(t*1.8+i/30)%1; rune(d,96+math.sin(i*3+u*6)*60*u,66-u*70,3,i,AU if i%2 else WHITE)
    if t>.6:
        u=(t-.6)/.4
        for k in (-1,1): d.line((P[0]-60,P[1]-40*k,P[0]+60,P[1]+40*k),fill=RED,width=int(12*(1-u))+2)
        splat(d,*P,u*48,r); burst(d,*P,int(u*130),WHITE,16)

FX={'ink-edict':(ink_edict,.7),'last-quill':(last_quill,.7),'escriba-splinter-rain':(splinter_rain,.55),
 'escriba-sapping-pulse':(sapping_pulse,.45),'escriba-sweeping-arc':(sweeping_arc,.6),'escriba-venomous-volley':(venomous_volley,.65),
 'escriba-soul-flare':(soul_flare,.6),'escriba-execution-strike':(execution_strike,.68),'escriba-rending-barrage':(rending_barrage,.7),
 'escriba-draining-mist':(draining_mist,.5),'escriba-crushing-impact':(crushing_impact,.55),'escriba-world-breaker':(world_breaker,.6)}
for name,(fn,hit) in FX.items():
    sheet=Image.new('RGBA',(W*N,H))
    for f in range(N):
        t=f/(N-1); im=Image.new('RGBA',(W,H),(16,12,28,int(140*min(1,(f+1)/3,(N-f)/3))))
        layer=Image.new('RGBA',(W,H)); fn(ImageDraw.Draw(layer),t,random.Random(7)); im.alpha_composite(layer)
        if 0<=t-hit<.07: im.alpha_composite(Image.new('RGBA',(W,H),(255,240,200,115)))
        sheet.paste(im,(f*W,0))
    sheet.save(f'sprites/boss-fx/{name}.png',optimize=True)
