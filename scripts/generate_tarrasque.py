"""Lote 10: Tarrasque, boss final."""
exec(open('scripts/generate_boss_fx_custodia.py').read().split('def root_snare')[0])
import shutil
PI=math.pi; BK=(8,2,16,255); DV=(64,22,110,255); VI=(150,55,225,255); PK=(255,100,240,255); AU=(242,166,40,255); BN=(238,224,190,255)
def cl(v): return max(0,min(1,v))
def fang(d,x,y,q,l,w,c=BN):
    u,s=math.cos(q),math.sin(q)
    poly(d,[(x+u*l,y+s*l),(x-s*w,y+u*w),(x+s*w,y-u*w)],c)
def beam(d,p0,p1,w):
    for c,k in ((BK,1.5),(DV,1.15),(VI,.8),(PK,.45),(WHITE,.18)): d.line((p0,p1),fill=c,width=max(1,int(w*k)))
def orb(d,x,y,R):
    for c,k in ((VI,1.35),(PK,1.12),(BK,1)): dot(d,x,y,R*k,c)
def rift(d,x,y,R,t,c=VI):
    for arm in range(5):
        pts=[(x+math.cos(arm*1.256+k*.3+t*8)*R*k/12,y+math.sin(arm*1.256+k*.3+t*8)*R*k/17) for k in range(13)]
        d.line(pts,fill=c,width=3)

def splinter_rain(d,t,r):
    for i in range(34):
        u=(t-r.random()*.62)/.27; x=r.randint(6,120)
        if 0<u<1: fang(d,x+35*(1-u),u*G-8,2.0,13,5,VI if i%3 else AU)
        elif 1<=u<1.8: burst(d,x,G,int((u-1)*20)+3,PK,6)
def sapping_pulse(d,t,r):
    for i in range(5):
        R=(t*1.6-i*.16)*150
        if R>0: d.arc((B[0]-R,40-R*.7,B[0]+R,40+R*.7),100,260,fill=(PK,VI,AU)[i%3],width=7)
    for i in range(16):
        u=(t*1.6+i/16)%1
        if t>.45: dot(d,P[0]+(B[0]-P[0])*u,P[1]+(40-P[1])*u+math.sin(u*8+i)*13,3*(1-u)+1,PK)
def sweeping_arc(d,t,r):
    g=cl(t*1.5); n=int(g*22)
    for i in range(n+1):
        u=i/22; x=180-u*195; y=P[1]+math.sin(u*PI*1.7)*30-4; R=15-u*11
        dot(d,x,y,R+1,BK); dot(d,x,y,R,DV); fang(d,x,y-R+2,-PI/2-.4,7,3,VI)
    if n: fang(d,x,y,PI,20,8,AU)
    if .45<t<.8: burst(d,*P,38,WHITE,12)
def venomous_volley(d,t,r):
    for i in range(6):
        u=(t-i*.085)/.42; tx=P[0]-30+i*12
        if 0<u<1:
            for k in range(6):
                v=cl(u-k*.04); orb(d,B[0]+(tx-B[0])*v,40+(G-40)*v-math.sin(v*PI)*(34+i*5),max(1,6-k))
        elif u>=1:
            h=math.sin(PI*cl((u-1)*.9))*30
            for k in range(-2,3): dot(d,tx+k*5,G-h*(1-abs(k)*.25),4,VI)
            d.ellipse((tx-13,G-3,tx+13,G+5),fill=DV,outline=PK)
def soul_flare(d,t,r):
    x,y=B[0]-6,36
    if t<.45:
        g=t/.45
        for i in range(30):
            q=i*2.4+t*6; R=(1-g)*65+8; d.line((x+math.cos(q)*R,y+math.sin(q)*R,x+math.cos(q)*(R+7),y+math.sin(q)*(R+7)),fill=PK)
        orb(d,x,y,3+g*13)
    else:
        u=(t-.45)/.55; ex=P[0]-20; ey=P[1]+math.sin(u*9)*10
        beam(d,(x,y),(ex,ey),34*math.sin(PI*cl(u*.9+.08))); orb(d,x,y,13*(1-u))
        if u>.15: burst(d,*P,int(20+u*40),PK,14); cracks(d,P[0],int(u*90),VI,r)
def execution_strike(d,t,r):
    x,y=P; gap=52 if t<.55 else max(0,52-(t-.55)*520)
    for s in (-1,1):
        jy=y+s*(gap+4)
        poly(d,[(x-46,jy+s*4),(x-30,jy+s*22),(x+30,jy+s*22),(x+46,jy+s*4),(x+30,jy+s*9),(x-30,jy+s*9)],DV)
        for i in range(-4,5): fang(d,x+i*10,jy+s*8,-s*PI/2,18 if i%2 else 11,4)
        eye=(x+s*20,jy+s*16); dot(d,*eye,3,PK)
    if t>=.65: burst(d,x,y,int((t-.65)*170),WHITE,18); d.line((x-60,y,x+60,y),fill=PK,width=max(1,int(8-(t-.65)*22)))

def p_soul_flare(d,t,r):
    x,y=P; g=cl(t*1.8); v=cl((t-.6)/.4)
    for ring,(n,l,c) in enumerate(((12,58,DV),(9,42,VI),(6,28,BN))):
        for i in range(n): fang(d,x,y,i*2*PI/n+t*(4-ring*3),l*g*(1+v*1.5),7,c)
    orb(d,x,y,4+g*9)
    if v: d.ellipse((x-v*150,y-v*95,x+v*150,y+v*95),outline=WHITE,width=5); burst(d,x,y,int(v*110),PK,24)
def p_execution(d,t,r):
    x,y=P
    if t<.55:
        g=t/.55; rift(d,x,14,10+g*40,t); fang(d,x,-30+g*40,PI/2,30+g*16,7)
    else:
        u=(t-.55)/.45; tip=min(G+6,30+u*500)
        beam(d,(x,0),(x,tip-40),14*(1-u)+2); fang(d,x,tip-48,PI/2,52,9)
        for k in range(1,4): d.line((x-9*k,tip-48-k*9,x,tip-40-k*9,x+9*k,tip-48-k*9),fill=BN,width=2)
        if tip>=G: cracks(d,x,int(u*160),PK,r); d.ellipse((x-u*120,G-u*34,x+u*120,G+u*34),outline=BN,width=3)
def p_rending(d,t,r):
    for i in range(12):
        u=(t-i*.065)/.13
        if 0<u<1.9:
            cx=P[0]+r.randint(-22,22); cy=P[1]+r.randint(-20,18); q=r.random()*6.28; c,s=math.cos(q),math.sin(q)
            for k in (-9,0,9):
                p0=(cx-c*42-s*k,cy-s*42+c*k); p1=(p0[0]+c*84*cl(u),p0[1]+s*84*cl(u))
                beam(d,p0,p1,max(1,5*(1.9-u)))
def p_draining(d,t,r):
    x,y=P; g=cl(t*2); R=60*g*(1-cl((t-.82)*5))
    rift(d,x,y,R*1.3,t); rift(d,x,y,R,-t,PK); orb(d,x,y,R*.28)
    for i in range(40):
        u=(t*1.5+r.random())%1; q=r.random()*6.28+u*4; k=(1-u)*110
        d.line((x+math.cos(q)*k,y+math.sin(q)*k*.6,x+math.cos(q+.18)*(k+5),y+math.sin(q+.18)*(k+5)*.6),fill=BN if i%3 else PK)
    for i in range(10):
        u=(t*1.7+i/10)%1
        if t>.45: dot(d,x+(B[0]-x)*u,y+(34-y)*u-math.sin(u*PI)*24,2,PK)
def p_crushing(d,t,r):
    x=P[0]
    if t<.6:
        g=t/.6; y=-40+g*g*(G+22); R=20+g*18
        for i in range(1,7): dot(d,x+i*11*(1-g*.4),y-i*14,max(1,R-i*4),(VI,DV)[i%2])
        orb(d,x,y,R); rift(d,x,y,R*.8,t,DV)
        for i in range(4): d.arc((x-R,y-R,x+R,y+R),i*90+t*300,i*90+t*300+30,fill=BN,width=3)
    else:
        u=(t-.6)/.4
        for c,k in ((DV,1),(VI,.8),(PK,.55),(WHITE,.3)):
            R=u*170*k; d.pieslice((x-R,G-R*.8,x+R,G+R*.8),180,360,fill=a(c,255*(1-u*.5)))
        cracks(d,x,int(u*180),AU,r)
        for i in range(20): fang(d,x+r.randint(-120,120)*u,G-r.randint(20,120)*u+120*u*u,i+u*9,8,4,DV)
def p_world(d,t,r):
    x,y=96,46
    if t<.5:
        g=t/.5; orb(d,x,y,3+g*30); rift(d,x,y,100*g,t); rift(d,x,y,70*g,-t,AU)
        for i in range(10): beam(d,(x+math.cos(i*.628+t*3)*150,y+math.sin(i*.628+t*3)*90),(x,y),g*3)
    elif t<.68:
        g=(t-.5)/.18
        for i in range(14):
            q=i*.449+.2; e=(x+math.cos(q)*140*g,y+math.sin(q)*90*g)
            d.line((x,y,(x+e[0])/2+r.randint(-12,12),(y+e[1])/2+r.randint(-12,12),e[0],e[1]),fill=WHITE,width=2)
        orb(d,x,y,30*(1-g)+2)
    else:
        u=(t-.68)/.32
        for i in range(34):
            q=r.random()*6.28; k=u*r.randint(30,170); px,py=x+math.cos(q)*k,y+math.sin(q)*k
            poly(d,[(px,py-9),(px+8,py+2),(px-5,py+8)],(BK,DV,VI,BN)[i%4])
        d.ellipse((x-u*180,y-u*120,x+u*180,y+u*120),outline=PK,width=7); beam(d,(0,y),(192,y),40*(1-u))

M='sprites/monsters/bosses/'
for i in (1,2):
    s=f'{M}BossRound100Phase{i}.png'; b=s.replace('.png','-base.png')
    if not os.path.exists(b): shutil.copy(s,b)
def load(i,h): return Image.open(f'{M}BossRound100Phase{i}-base.png').convert('RGBA').resize((h,h),0)
k1,k2=load(1,112),load(2,112)
def awakening(im,t,r):
    d=ImageDraw.Draw(im); x=96; sh=r.choice((-3,0,3)) if .2<t<.55 else 0
    if t<.58:
        im.alpha_composite(k1,(x-56+sh,0))
        if t>.18:
            u=cl((t-.18)/.4)
            for i in range(int(u*11)):
                q=i*.57+.3; bolt=[(x-20,28)]+[(x-20+math.cos(q)*k*18*u+r.randint(-4,4),28+math.sin(q)*k*13*u+r.randint(-4,4)) for k in (1,2,3)]
                d.line(bolt,fill=WHITE if i%3==0 else PK,width=2)
            orb(d,x-6,34,u*13)
    else:
        u=(t-.58)/.42; rift(d,x,40,110*cl(u*2),t); im.alpha_composite(k2,(x-56,int(14*(1-cl(u*2.2)))))
        for i in range(30):
            q=r.random()*6.28; k=u*r.randint(50,200); px,py=x-12+math.cos(q)*k,30+math.sin(q)*k+u*u*40
            poly(d,[(px,py-6),(px+6,py+2),(px-4,py+5)],(DV,VI,AU)[i%3])
        for i in range(3):
            R=(u*1.7-i*.22)*140
            if R>0: d.ellipse((x-R,30-R*.55,x+R,30+R*.55),outline=(WHITE,BN,PK)[i],width=3)
F1=(splinter_rain,sapping_pulse,sweeping_arc,venomous_volley,soul_flare,execution_strike)
FX={f'tarrasque-{n}':(f,h,24) for n,f,h in zip(('splinter-rain','sapping-pulse','sweeping-arc','venomous-volley','soul-flare','execution-strike'),F1,(.55,.45,.55,.65,.55,.65))}
for n,f,h,c in (('soul-flare',p_soul_flare,.6,24),('execution-strike',p_execution,.63,24),('rending-barrage',p_rending,.75,24),
    ('draining-mist',p_draining,.82,24),('crushing-impact',p_crushing,.6,24),('world-breaker',p_world,.68,32)):
    FX[f'tarrasque-phase-two-{n}']=(f,h,c)
FX['tarrasque-awakening']=(awakening,.58,32)
for name,(fn,hit,n) in FX.items():
    sheet=Image.new('RGBA',(W*n,H))
    for f in range(n):
        t=f/(n-1); r=random.Random(7); fade=min(1,(f+1)/3,(n-f)/3)
        im=Image.new('RGBA',(W,H),(14,2,30,int(175*fade)))
        if fn is awakening: fn(im,t,r)
        else:
            layer=Image.new('RGBA',(W,H)); fn(ImageDraw.Draw(layer),t,r); im.alpha_composite(layer)
        d=ImageDraw.Draw(im); e=random.Random(5)
        for i in range(30): d.point((e.randint(0,W),(e.randint(0,H)-t*e.randint(30,110))%H),fill=a(PK if i%3 else AU,255*fade))
        if 0<=t-hit<.07: im.alpha_composite(Image.new('RGBA',(W,H),(240,205,255,150)))
        if abs(t-hit)<.14: d=ImageDraw.Draw(im); d.rectangle((0,0,W,7),fill=BK); d.rectangle((0,H-8,W,H),fill=BK)
        sheet.paste(im,(f*W,0))
    sheet.save(f'sprites/boss-fx/{name}.png',optimize=True)

body=load(2,768); frames=[]
for f in range(8):
    p=f/8; back=Image.new('RGBA',(256,256)); d=ImageDraw.Draw(back)
    rift(d,127,58,74+math.sin(p*2*PI)*5,p*PI/20*0+p*.157,a(VI,180))
    for i in range(14):
        q=i*PI/7+p*PI/7; fang(d,127+math.cos(q)*60,56+math.sin(q)*48,q,15 if i%2 else 9,2,a(BN,220))
    for i in range(3):
        u=(p+i/3)%1; d.ellipse((135-50-u*60,236-8-u*8,135+50+u*60,236+8+u*8),outline=a(PK,255*(1-u)),width=2)
    out=back.resize(body.size,0); out.alpha_composite(body)
    top=Image.new('RGBA',(256,256)); d=ImageDraw.Draw(top)
    for x in (123,132): dot(d,x,46,1.5+math.sin(p*2*PI),a(PK,240))
    orb(d,127,77,3+1.5*math.sin(p*2*PI))
    for i in range(30):
        e=random.Random(i); u=(p+e.random())%1; x=e.randint(60,200)
        d.rectangle((x,170-u*165,x+1,171-u*165),fill=a(PK if i%3 else AU,255*(1-u)))
    out.alpha_composite(top.resize(body.size,0)); frames.append(out)
frames[0].save(M+'BossRound100Phase2.png',save_all=True,append_images=frames[1:],duration=100,loop=0,disposal=1,blend=0)
c=Image.new('RGBA',(960,540),(70,70,80,255))
for j,(n,fs) in enumerate((('awakening',(3,12,16,20,26)),('phase-two-world-breaker',(8,14,18,24,28)))):
    s=Image.open(f'sprites/boss-fx/tarrasque-{n}.png')
    for i,f in enumerate(fs): c.alpha_composite(s.crop((f*192,0,f*192+192,108)),(i*192,j*108))
c.alpha_composite(frames[1].resize((324,324),0),(318,216)); c.save('/home/claude/t2.png')
