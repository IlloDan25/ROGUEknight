"""Lote 9: Vigilia Roja."""
exec(open('scripts/generate_boss_fx_custodia.py').read().split('def root_snare')[0])
from PIL import ImageFilter
import shutil
PI=math.pi; BK=(10,4,8,255); RD=(215,22,46,255); DR=(105,8,28,255); PK=(255,120,130,255); IV=(235,222,200,255); ST=(95,88,100,255); AU=(196,152,72,255)
def cl(v): return max(0,min(1,v))
def sword(d,x,y,q,L=46,glow=True):
    """(x,y) = punta; q = dirección hacia la que apunta."""
    u,v=math.cos(q),math.sin(q)
    R=lambda a_,b:(x-a_*u-b*v,y-a_*v+b*u)
    if glow: d.line([R(0,0),R(L,0)],fill=a(RD,120),width=13)
    poly(d,[R(0,0),R(9,4),R(L*.72,4),R(L*.72,-4),R(9,-4)],RD)
    d.line([R(3,0),R(L*.7,0)],fill=PK,width=1)
    line(d,[R(L*.72,-9),R(L*.72,9)],AU,2); line(d,[R(L*.72,0),R(L,0)],ST,3)
def slash(d,x,y,R,a0,a1,w):
    for k,c,g in ((1.5,BK,3),(1,DR,1),(.65,RD,0),(.25,IV,-1)):
        d.arc((x-R-g,y-R-g,x+R+g,y+R+g),a0,a1,fill=c,width=max(1,int(w*k)))
def eye(d,x,y,w,o=1):
    h=max(1,w*.6*o); d.ellipse((x-w,y-h,x+w,y+h),fill=IV,outline=BK)
    if o>.4: dot(d,x,y,h*.75,RD); d.line((x,y-h*.6,x,y+h*.6),fill=BK,width=2)
def bolt(d,p0,p1,r,w=2):
    pts=[p0]+[(p0[0]+(p1[0]-p0[0])*i/8+r.randint(-7,7),p0[1]+(p1[1]-p0[1])*i/8+r.randint(-7,7)) for i in range(1,8)]+[p1]
    d.line(pts,fill=BK,width=w+4); d.line(pts,fill=RD,width=w+1); d.line(pts,fill=PK,width=1)
def flame(d,x,y,h,w,ph):
    for k,c in ((1,BK),(.75,DR),(.45,RD)):
        d.polygon([(x-w*k,y),(x-w*k*.5,y-h*k*.5),(x+math.sin(ph)*w,y-h*k),(x+w*k*.6,y-h*k*.45),(x+w*k,y)],fill=c)

# Fase 1: caballero que maneja la espada levitando
def red_oath(d,t,r):
    if t<.5:
        g=t/.5; sword(d,B[0]-10,70-g*48,PI*.5+g*PI*2.5)
    else:
        u=cl((t-.5)/.15); x=B[0]-10+(P[0]-24-B[0])*u
        d.line((B[0],30,x,P[1]),fill=RD,width=int(8*(1-cl(t*3-2)))+1); sword(d,x,P[1],PI*.9,60)
        if u>=1: burst(d,*P,int((t-.65)*110),PK,12)
def cloak_witness(d,t,r):
    for i in range(11):
        x=r.randint(96,184); y=r.randint(8,80); o=cl(t*4-i*.15); eye(d,x,y,7,o)
        if t>.55: d.line((x,y,P[0],P[1]),fill=a(RD,int(230*(1-cl((t-.8)*5)))),width=2)
    if t>.6: eye(d,P[0],P[1],22*cl((t-.6)*5)); burst(d,*P,int((t-.6)*100),RD,14)
def splinter_rain(d,t,r):
    for i in range(7):
        x=12+i*15; u=cl((t-.3-i*.055)/.16)
        if u<=0: sword(d,x,22+min(1,t*4)*8+math.sin(t*20+i)*2,PI/2,30)
        else:
            sword(d,x,30+u*(G-26),PI/2,30,u<1)
            if u>=1: cracks(d,x,9,RD,r)
def sapping_pulse(d,t,r):
    x,y=B[0]-14,44; sword(d,x,y+30,PI/2,56)
    for i in range(4):
        R=(t*1.7-i*.2)*140
        if R>0: slash(d,x,y+20,R,120,240,5)
    for i in range(16):
        u=(t*1.6+i/16)%1
        if t>.4: dot(d,P[0]+(x-P[0])*u,P[1]+(y-P[1])*u+math.sin(u*9+i)*9,2,PK if i%2 else RD)
def sweeping_arc(d,t,r):
    q=-.4+cl((t-.2)*1.8)*(PI*2.2); cx,cy=P[0]+10,P[1]-4
    if t>.2: slash(d,cx,cy,44,math.degrees(q)-130,math.degrees(q),13)
    sword(d,cx+math.cos(q)*52,cy+math.sin(q)*52,q)
    if .45<t<.7: burst(d,*P,30,IV,10)
def crushing_impact(d,t,r):
    x=P[0]
    if t<.55:
        g=cl(t/.4); sword(d,x,26-g*10+max(0,t-.45)*600,PI/2,40+g*36)
    else:
        u=(t-.55)/.45; sword(d,x,G,PI/2,76); cracks(d,x,int(u*120),RD,r)
        for i in range(-4,5):
            if i: flame(d,x+i*14,G+5,(40-abs(i)*6)*math.sin(PI*cl(u*1.6-abs(i)*.1)),5,i+t*20)

# Fase 2: contrato demoníaco, todo desatado
def thousand_gazes(d,t,r):
    for i in range(22):
        eye(d,r.randint(4,188),r.randint(4,62),r.randint(3,8),cl(t*6-i*.14))
    for i,(x0,y0,x1,y1) in enumerate(((150,0,0,108),(0,6,120,108),(192,66,0,66))):
        u=(t-.35-i*.17)/.12
        if u>0:
            g=cl(u); w=max(1,int(16*(2.2-u)))
            for c,k in ((BK,1.6),(RD,1),(IV,.3)): d.line((x0,y0,x0+(x1-x0)*g,y0+(y1-y0)*g),fill=c,width=max(1,int(w*k)))
def unavoidable_vow(d,t,r):
    x,y=P
    if t<.62:
        o=cl(t*3); d.line((x-24*o,y+16*o,x+24*o,y-16*o),fill=BK,width=9); d.line((x-24*o,y+16*o,x+24*o,y-16*o),fill=RD,width=3)
        for i in range(8):
            q=i*PI/4+t*4; k=80-t*75; sword(d,x+math.cos(q)*k,y+math.sin(q)*k*.7,q+PI,24)
    else:
        u=(t-.62)/.38
        for i in range(8): sword(d,x-math.cos(i*PI/4)*(8+u*14),y-math.sin(i*PI/4)*(6+u*10),i*PI/4+PI,42)
        for i in range(6): bolt(d,(x,y),(x+math.cos(i)*u*150,y+math.sin(i)*u*90),r,3 if u<.5 else 1)
def draining_mist(d,t,r):
    for i in range(16): flame(d,i*12,H+4,cl(t*2.5)*(24+i*29%50),9,i+t*23)
    x,y=P
    for i in range(7):
        q=i*.9+t*6
        d.line([(B[0]+(x-B[0])*k/10,40+i*8+(y-40-i*8)*k/10+math.sin(k+q*2)*10) for k in range(int(cl(t*2)*10)+1)],fill=BK if i%2 else RD,width=4)
    if t>.5: eye(d,B[0],22,26,cl((t-.5)*5))
def execution_strike(d,t,r):
    x=P[0]
    if t<.55:
        g=t/.55; X=B[0]+(x+30-B[0])*g; Y=60-math.sin(g*PI*.62)*52
        for k in range(5,-1,-1):
            j=max(0,g-k*.07); xx=B[0]+(x+30-B[0])*j; yy=60-math.sin(j*PI*.62)*52
            poly(d,[(xx-9,yy+12),(xx-4,yy-10),(xx-10,yy-18),(xx+1,yy-13),(xx+9,yy-19),(xx+8,yy-7),(xx+14,yy+14)],a(BK if k else DR,255-k*40))
        sword(d,X-30,Y+22,2.5,52); eye(d,X,Y-6,3)
    else:
        u=(t-.55)/.45; slash(d,x+6,y0 if False else P[1]-10,52,60,60+min(1,u*4)*250,20*(1-u)+3); slash(d,x+6,P[1]-10,36,240,240+min(1,u*3)*200,12*(1-u)+2)
        for i in range(9): flame(d,x+(i-4)*u*24,G+6,(1-u)*(68-abs(i-4)*11),8,i+t*25)
        cracks(d,x,int(u*150),RD,r)
def rending_barrage(d,t,r):
    for i in range(14):
        u=(t-i*.058)/.13
        if 0<u<1.8:
            x=P[0]+r.randint(-28,28); y=P[1]+r.randint(-24,22); q=r.randint(0,359)
            slash(d,x,y,r.randint(16,38),q,q+min(1,u)*170,max(2,9*(1.8-u)))
            if u<1: bolt(d,(x,y),(x+r.randint(-60,60),y+r.randint(-45,45)),r,1)
    if t>.82: burst(d,*P,int((t-.82)*380),IV,20)
def world_breaker(d,t,r):
    g=cl(t/.4); sword(d,96,10+g*4+max(0,t-.5)*620 if t<.64 else G+6,PI/2,40+g*56)
    if t<.64:
        for i in range(6): bolt(d,(96,30),(96+math.cos(i+t*9)*95*g,30+math.sin(i+t*9)*55*g),r,1)
        eye(d,96,30,18*g)
    else:
        u=(t-.64)/.36
        for m,c in ((1,BK),(.8,DR),(.55,RD),(.25,IV)):
            R=u*200*m; d.ellipse((96-R,G-R*.75,96+R,G+R*.75),fill=a(c,255*(1-u*.45)))
        for i in range(9): bolt(d,(96,G),(i*24,max(0,G-u*130)),r,3)
        for i in range(14): flame(d,i*15,H+4,math.sin(PI*cl(u*.9+.05))*(46+i*31%44),9,i+t*24)

M='sprites/monsters/bosses/'
def load(f,h):
    im=Image.open(M+f).convert('RGBA'); return im.resize((int(im.width*h/im.height),h),0)
base2=M+'round-90-phase-2-base.png'
if not os.path.exists(base2): shutil.copy(M+'round-90-phase-2.png',base2)
k1=load('round-90.png',100); k2=load('round-90-phase-2-base.png',100); demon=load('BossRound100Phase1.png',112)
dm=Image.new('RGBA',demon.size,RD); dm.putalpha(demon.getchannel('A'))

def awakening(im,t,r):
    d=ImageDraw.Draw(im); x=96
    if t>.56:
        g=cl((t-.56)/.14)
        ghost=dm.copy(); ghost.putalpha(dm.getchannel('A').point(lambda v:int(v*g*.75*(1-cl((t-.85)*6)))))
        im.alpha_composite(ghost,(x-demon.width//2,0))
        d.ellipse((x-60*g,G-4,x+60*g,G+14),outline=RD,width=2)
        for i in range(10):
            q=i*PI/5+t*5; dot(d,x+math.cos(q)*60*g,G+5+math.sin(q)*9,2,PK)
    if t<.82:
        kneel=int(10*cl((t-.18)*6)*(1-cl((t-.42)*6))) + int(12*cl((t-.56)*9))
        shake=r.choice((-2,2)) if .56<t<.7 else 0
        im.alpha_composite(k1,(x-k1.width//2+shake,6+kneel))
    if t<.2: f=cl(t/.2); sword(d,x-34-f*8,60+f*34,2.6-f*.9,44)          # se le cae
    elif t<.3: sword(d,x-42,94,PI-.05,44,False); burst(d,x-42,94,10,IV,6) # en el suelo
    elif t<.44: f=(t-.3)/.14; sword(d,x-42+f*14,94-f*40,PI-f*1.6,44)   # la recoge
    elif t<.56: f=(t-.44)/.12; sword(d,x-28+f*76,54-f*48,PI*.45-f*PI*2.3,50) # la alza por detrás
    elif t<.82:
        f=cl((t-.56)/.05); sword(d,x+40-f*56,8+f*52,2.35,70)          # se atraviesa la espalda
        if f>=1:
            for i in range(26):
                u=cl((t-.6)*4+r.random()*.3-.15); q=r.random()*6.28
                dot(d,x+math.cos(q)*u*60,46+math.sin(q)*u*35+u*u*30,2,RD)
        for i in range(6):
            if t>.68: bolt(d,(x,50),(x+math.cos(i*1.05)*110,50+math.sin(i*1.05)*70),r,2)
    else:
        u=(t-.82)/.18
        for i in range(17): flame(d,i*12,H+6,(1-u*.7)*(50+i*37%55),10,i+t*26)
        im.alpha_composite(k2,(x-k2.width//2,6))
        for i in range(3): R=(u*1.6-i*.2)*130; R>0 and d.ellipse((x-R,54-R*.6,x+R,54+R*.6),outline=(IV,RD,DR)[i],width=3)

P1={'red-oath':(red_oath,.65),'cloak-witness':(cloak_witness,.6),'vigilia-roja-splinter-rain':(splinter_rain,.55),
 'vigilia-roja-sapping-pulse':(sapping_pulse,.45),'vigilia-roja-sweeping-arc':(sweeping_arc,.55),'vigilia-roja-crushing-impact':(crushing_impact,.56)}
P2={'thousand-gazes':(thousand_gazes,.7),'unavoidable-vow':(unavoidable_vow,.63),'vigilia-roja-phase-two-draining-mist':(draining_mist,.55),
 'vigilia-roja-phase-two-execution-strike':(execution_strike,.56),'vigilia-roja-phase-two-rending-barrage':(rending_barrage,.83),
 'vigilia-roja-phase-two-world-breaker':(world_breaker,.65)}
def render(name,fn,hit,n,direct=False):
    sheet=Image.new('RGBA',(W*n,H))
    for f in range(n):
        t=f/(n-1); r=random.Random(7)
        im=Image.new('RGBA',(W,H),(20,0,6,int(170*min(1,(f+1)/3,(n-f)/3))))
        if direct: fn(im,t,r)
        else:
            layer=Image.new('RGBA',(W,H)); fn(ImageDraw.Draw(layer),t,r); im.alpha_composite(layer)
        if 0<=t-hit<.07: im.alpha_composite(Image.new('RGBA',(W,H),(255,190,190,140)))
        if n>16 and abs(t-hit)<.14:
            d=ImageDraw.Draw(im); d.rectangle((0,0,W,7),fill=BK); d.rectangle((0,H-8,W,H),fill=BK)
        sheet.paste(im,(f*W,0))
    sheet.save(f'sprites/boss-fx/{name}.png',optimize=True)
for k,(fn,h) in P1.items(): render(k,fn,h,16)
for k,(fn,h) in P2.items(): render(k,fn,h,24)
render('vigilia-roja-awakening',awakening,.61,32,True)

# Forma de fase 2 animada
body=Image.open(base2).convert('RGBA'); frames=[]
for f in range(8):
    p=f/8; back=Image.new('RGBA',(216,288)); d=ImageDraw.Draw(back)
    for i in range(2): u=(p+i/2)%1; d.ellipse((108-40-u*62,268-7-u*9,108+40+u*62,268+7+u*9),outline=a(RD,255*(1-u)),width=2)
    for i,(sx,sy) in enumerate(((22,80),(34,34),(188,130))):
        sword(d,sx,sy+40+math.sin(p*2*PI+i*2)*6,PI/2,44)
    out=back.resize(body.size,0); out.alpha_composite(body)
    top=Image.new('RGBA',(216,288)); d=ImageDraw.Draw(top)
    for x,y,w in ((68,68,3),(100,114,9),(141,75,7),(60,196,5),(151,204,6)):
        dot(d,x,y,w*.45+math.sin(p*2*PI+x),a(RD,210)); d.point((x-1,y-1),fill=IV)
    q=random.Random(f)
    for i in range(3):
        x,y=q.randint(50,170),q.randint(60,230); bolt(d,(x,y),(x+q.randint(-28,28),y+q.randint(-28,28)),q,1)
    for i in range(26):
        e=random.Random(i); u=(p+e.random())%1; x=e.randint(30,190)
        d.rectangle((x,260-u*230,x+1,261-u*230),fill=a(PK if i%3 else RD,255*(1-u)))
    out.alpha_composite(top.resize(body.size,0)); frames.append(out)
frames[0].save(M+'round-90-phase-2.png',save_all=True,append_images=frames[1:],duration=90,loop=0,disposal=1,blend=0)
c=Image.new('RGBA',(192*6,540),(70,70,80,255))
s=Image.open('sprites/boss-fx/vigilia-roja-awakening.png')
for i,f in enumerate((3,8,12,16,21,29)): c.alpha_composite(s.crop((f*192,0,f*192+192,108)),(i*192,0))
c.alpha_composite(frames[1].resize((324,432),0),(400,108)); c.save('/home/claude/v2.png')
