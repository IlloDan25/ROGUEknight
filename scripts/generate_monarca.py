"""Lote 3: Monarca de la Veta Negra."""
exec(open('scripts/generate_boss_fx_custodia.py').read().split('def root_snare')[0])
ORE=(34,28,44,255); VIO=(150,95,255,255); LIL=(215,190,255,255); GOLD=(255,200,70,255); ROCK=(84,76,92,255); PI=math.pi
def gem(d,x,y,w,h,c=ORE,v=VIO):
    poly(d,[(x,y-h),(x+w,y-h*.35),(x+w*.6,y),(x-w*.6,y),(x-w,y-h*.35)],c)
    d.line((x,y-h+2,x-w*.3,y-2),fill=v,width=1)
def shard(d,x,y,q,l,c=ORE,v=VIO):
    u,s=math.cos(q),math.sin(q)
    poly(d,[(x+u*l,y+s*l),(x-s*l*.25,y+u*l*.25),(x-u*l*.5,y-s*l*.5),(x+s*l*.25,y-u*l*.25)],c)
    d.line((x,y,x+u*l*.8,y+s*l*.8),fill=v)
def bolt(d,p0,p1,r,c=VIO,w=2,j=6):
    pts=[p0]+[(p0[0]+(p1[0]-p0[0])*i/7+r.randint(-j,j),p0[1]+(p1[1]-p0[1])*i/7+r.randint(-j,j)) for i in range(1,7)]+[p1]
    d.line(pts,fill=INK,width=w+2); d.line(pts,fill=c,width=w)

def seam_splitter(d,t,r):
    g=min(1,t*2); bolt(d,(B[0],G),(B[0]-140*g,G),r,GOLD,2,3)
    if t>.45:
        o=math.sin(min(1,(t-.45)*2.2)*PI)*20; x=P[0]
        d.polygon([(x,0),(x+o,55),(x,G+8),(x-o,55)],fill=INK,outline=VIO)
        d.line((x,0,x,G+8),fill=WHITE,width=int(o/5)+1)
        for s in (-1,1):
            for k in range(5): gem(d,x+s*(o+4),22+k*16,5,11)
def orequake(d,t,r):
    for i in range(11):
        x=6+i*11; u=min(1,max(0,t*2.2-abs(i-4)*.14))
        dy=math.sin(t*40+i)*2
        if u: gem(d,x+dy,G+6,8,u*(18+r.randint(0,28)),ORE if i%2 else ROCK,GOLD if i%3==0 else VIO)
    for i in range(20): dot(d,r.randint(5,125),(r.randint(0,90)+t*130)%100,r.randint(1,2),ROCK)
def splinter_rain(d,t,r):
    for i in range(30):
        x=r.randint(5,110); u=(t-r.random()*.6)/.3
        if 0<u<1: shard(d,x+40*(1-u),u*G-6,2.0,11,ORE if i%4 else GOLD)
        elif u>=1 and u<2.2: shard(d,x,G,2.0-PI,6)
def sapping_pulse(d,t,r):
    x,y=P
    for i in range(6):
        q=i*PI/3; e=(x+math.cos(q)*44,y+math.sin(q)*30)
        if t>.15: gem(d,e[0],e[1]+9,5,17)
        if t>.35: bolt(d,(x,y),e,random.Random(int(t*30)+i),VIO,1,4)
    if t>.55:
        u=(t-.55)/.45
        for i in range(8):
            v=max(0,u-i*.07); dot(d,x+(B[0]-x)*v,y+(B[1]-y)*v-math.sin(v*PI)*30,3,LIL)
def sweeping_arc(d,t,r):
    q=-1.0-min(1,t*1.5)*2.6; cx,cy=P[0]+22,G-6
    for k in range(9):
        v=q+k*.17
        shard(d,cx+math.cos(v)*48,cy+math.sin(v)*48,v,20-k*2,ORE,GOLD)
    d.arc((cx-62,cy-62,cx+62,cy+62),math.degrees(q),math.degrees(q)+110,fill=LIL,width=4)
    if .3<t<.75: burst(d,*P,32,GOLD,9)
def venomous_volley(d,t,r):
    for i in range(7):
        u=(t-i*.08)/.35; ty=P[1]-26+i*8
        if 0<u<1:
            x=B[0]+(P[0]-B[0])*u; y=B[1]+(ty-B[1])*u
            for k in range(1,5): dot(d,x+k*7,y-(ty-B[1])*k*.05,4-k*.7,a(VIO,200-k*35))
            shard(d,x,y,PI,12)
        elif 1<=u<1.8: burst(d,P[0],ty,int((u-1)*16)+4,VIO,6)
def soul_flare(d,t,r):
    x,y=P; s=min(1,t/.6)
    if t<.6:
        for i in range(12):
            q=i*PI/6+t*5; k=55*(1-s)+9
            shard(d,x+math.cos(q)*k,y+math.sin(q)*k,q+PI,10)
        dot(d,x,y,s*12,INK); dot(d,x,y,s*6,LIL)
    else:
        u=(t-.6)/.4
        for k in range(14): shard(d,x+math.cos(k*.449)*u*75,y+math.sin(k*.449)*u*55,k*.449,18*(1-u)+4,VIO,WHITE)
        dot(d,x,y,26*(1-u),LIL); dot(d,x,y,14*(1-u),WHITE)
def execution_strike(d,t,r):
    x=P[0]; y=min(G,6+max(0,t-.45)*380)
    for i,o in enumerate((-20,-10,0,10,20)): shard(d,x+o,max(4,22*min(1,t*3))-6+abs(o)*.2,-PI/2,12,GOLD,WHITE)
    poly(d,[(x,y),(x-8,y-14),(x-4,y-62),(x+4,y-62),(x+8,y-14)],ORE)
    d.line((x,y-60,x,y-4),fill=GOLD,width=2); line(d,[(x-16,y-62),(x+16,y-62)],GOLD,4)
    line(d,[(x,y-64),(x,y-80)],ROCK,4); gem(d,x,y-80,5,10,VIO,WHITE)
    if y>=G: cracks(d,x,int((t-.65)*200),GOLD,r); burst(d,x,G,int((t-.65)*120),LIL,14)
def rending_barrage(d,t,r):
    for i in range(8):
        u=(t-i*.09)/.2
        if 0<u<1.3:
            x=P[0]+r.randint(-24,24); y=P[1]+r.randint(-20,16); s=1 if i%2 else -1; g=min(1,u)
            p0=(x-s*30,y-20); p1=(p0[0]+s*60*g,p0[1]+40*g)
            d.line((p0,p1),fill=VIO,width=6); d.line((p0,p1),fill=WHITE,width=2); shard(d,*p1,math.atan2(40,s*60),12,ORE,GOLD)
def draining_mist(d,t,r):
    x=P[0]
    for i in range(34):
        q=i*.55+t*7; h=i*2.1*min(1,t*2)
        dot(d,x+math.cos(q)*(14+i*.6),G-h+math.sin(q)*5,6-i*.1,a(ORE if i%3 else VIO,185))
    for i in range(12):
        u=(t*1.7+i/12)%1
        if t>.4: gem(d,x+(B[0]-x)*u,P[1]+(B[1]-P[1])*u+math.sin(u*10+i)*8,3,8,VIO,WHITE)
def crushing_impact(d,t,r):
    g=min(1,t*1.8); x=P[0]
    for s in (-1,1):
        e=x+s*(62-48*g) if t<.6 else x+s*14
        poly(d,[(e,28),(e+s*30,20),(e+s*36,G),(e+s*4,G),(e-s*4,66),(e+s*3,48)],ROCK)
        for k in (36,56,74): gem(d,e+s*8,k,4,11,ORE,GOLD)
    if t>=.55:
        u=t-.55; burst(d,x,P[1],int(u*130),WHITE,16)
        for i in range(18): dot(d,x+r.randint(-80,80)*u,P[1]+r.randint(-90,40)*u+150*u*u,2,ROCK)
def world_breaker(d,t,r):
    g=min(1,t*2); x=P[0]+18; R=6+28*g
    y=24 if t<.6 else min(G-10,24+(t-.6)*330)
    for i in range(16):
        q=i*PI/8+t*4; k=R+(1-g)*60
        shard(d,x+math.cos(q)*k,y+math.sin(q)*k,q,14)
    dot(d,x,y,R,ORE);
    for i in range(5): bolt(d,(x,y),(x+math.cos(i*1.3)*R,y+math.sin(i*1.3)*R),r,GOLD,1,3)
    if y>=G-10:
        u=t-.76; cracks(d,x,int(u*500),VIO,r)
        for i in range(3): d.arc((x-max(0,u*600-i*30),G-50-i*8,x+max(0,u*600-i*30),G+30),180,360,fill=(WHITE,GOLD,VIO)[i],width=4)

FX={'seam-splitter':(seam_splitter,.6),'orequake':(orequake,.4),'monarca-splinter-rain':(splinter_rain,.5),
 'monarca-sapping-pulse':(sapping_pulse,.4),'monarca-sweeping-arc':(sweeping_arc,.45),'monarca-venomous-volley':(venomous_volley,.6),
 'monarca-soul-flare':(soul_flare,.6),'monarca-execution-strike':(execution_strike,.67),'monarca-rending-barrage':(rending_barrage,.5),
 'monarca-draining-mist':(draining_mist,.5),'monarca-crushing-impact':(crushing_impact,.6),'monarca-world-breaker':(world_breaker,.8)}
for name,(fn,hit) in FX.items():
    sheet=Image.new('RGBA',(W*N,H))
    for f in range(N):
        t=f/(N-1); im=Image.new('RGBA',(W,H),(10,6,18,int(145*min(1,(f+1)/3,(N-f)/3))))
        layer=Image.new('RGBA',(W,H)); fn(ImageDraw.Draw(layer),t,random.Random(7)); im.alpha_composite(layer)
        if 0<=t-hit<.07: im.alpha_composite(Image.new('RGBA',(W,H),(230,215,255,125)))
        sheet.paste(im,(f*W,0))
    sheet.save(f'sprites/boss-fx/{name}.png',optimize=True)
