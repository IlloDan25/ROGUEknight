"""Lote 2: Sacristán del Pozo (ataques, transformación y forma de fase 2)."""
exec(open('scripts/generate_boss_fx_custodia.py').read().split('def root_snare')[0])
from PIL import ImageFilter, ImageChops
import shutil
T=(70,230,205,255); DT=(20,100,110,255); BR=(176,132,62,255); IRON=(125,105,95,255)
BONE=(215,200,165,255); AM=(255,188,70,255); PI=math.pi
def bell(d,x,y,s,ang=0,c=BR):
    q=math.radians(ang)
    def R(p): return (x+(p[0]*math.cos(q)-p[1]*math.sin(q))*s, y+(p[0]*math.sin(q)+p[1]*math.cos(q))*s)
    poly(d,[R(p) for p in ((-4,0),(4,0),(8,5),(10,17),(14,22),(-14,22),(-10,17),(-8,5))],c)
    d.line([R((-9,17)),R((9,17))],fill=AM,width=1)
    cx,cy=R((0,25)); dot(d,cx,cy,max(1,3*s),IRON)
def chain(d,p0,p1,n=16,c=IRON):
    for i in range(n):
        x=p0[0]+(p1[0]-p0[0])*i/n; y=p0[1]+(p1[1]-p0[1])*i/n
        d.ellipse((x-3,y-2,x+3,y+2) if i%2 else (x-2,y-3,x+2,y+3),outline=c,width=1)
def ring(d,x,y,R,c,w=2,sq=.6):
    if R>0: d.ellipse((x-R,y-R*sq,x+R,y+R*sq),outline=c,width=w)
def skull(d,x,y,s,c=BONE):
    d.ellipse((x-6*s,y-7*s,x+6*s,y+4*s),fill=c,outline=INK)
    d.rectangle((x-3*s,y+2*s,x+3*s,y+7*s),fill=c,outline=INK)
    for k in (-2.5,2.5): dot(d,x+k*s,y-s,1.6*s,INK); dot(d,x+k*s,y-s,.7*s,T)

def drowned_toll(d,t,r):
    bell(d,P[0],6,1.5,math.sin(t*14)*32*(1-t*.5))
    for i in range(4): ring(d,P[0],P[1],(t*2-.5-i*.2)*70,T if i%2 else DT,3)
    h=max(0,t-.3)*50
    d.polygon([(0,H)]+[(x,G+8-h*.6+math.sin(x/9+t*12)*4) for x in range(0,121,6)]+[(120,H)],fill=a(DT,160))
def chain_requiem(d,t,r):
    g=min(1,t*2)
    for p in ((0,0),(96,0),(0,108),(110,108),(48,0)):
        chain(d,p,(p[0]+(P[0]-p[0])*g,p[1]+(P[1]-p[1])*g),20)
    if t>.55:
        u=t-.55
        for i in range(3): ring(d,P[0],P[1]-14+i*14,26-u*26,AM,2,.35)
        burst(d,*P,int(u*80),T)
def splinter_rain(d,t,r):
    for i in range(22):
        x=r.randint(10,118); u=(t-r.random()*.6)/.35
        if 0<u<1: bell(d,x,-12+u*(G-8),.4,r.randint(-40,40),IRON if i%3 else BR)
        elif 1<=u<1.7: ring(d,x,G,(u-1)*18,T,1,.4)
def sapping_pulse(d,t,r):
    for i in range(5):
        u=t*1.6-i*.16
        if 0<u<1:
            x=B[0]+(P[0]-B[0])*u
            d.arc((x-10,B[1]-12-u*26,x+22,B[1]+12+u*30),120,240,fill=T,width=3)
    for i in range(10):
        u=(t*1.5+i/10)%1
        if t>.45: skull(d,P[0]+(B[0]-P[0])*u,P[1]+math.sin(u*PI*2+i)*18,.45,T)
def sweeping_arc(d,t,r):
    q=2.5-min(1,t*1.5)*2.2; x=P[0]+math.cos(q)*62; y=4+math.sin(q)*66
    for k in range(5,0,-1):
        v=q+k*.13; dot(d,P[0]+math.cos(v)*62,4+math.sin(v)*66,11-k,a(T,200-k*32))
    chain(d,(P[0],0),(x,y),18); bell(d,x,y-8,1,math.degrees(q)-90)
    if .3<t<.7: burst(d,*P,34,WHITE,12)
def crushing_impact(d,t,r):
    y=min(G-44,-70+t*t*420); bell(d,P[0],y,2,0)
    if y>=G-44:
        u=t-.55
        for i in range(3): ring(d,P[0],G,(u*2-i*.18)*90,T if i else WHITE,3,.3)
        cracks(d,P[0],int(u*140),AM,r)
def draining_mist(d,t,r):
    d.ellipse((P[0]-40,G-10,P[0]+40,G+10),fill=a(DT,200),outline=T)
    for i in range(9):
        x=P[0]-32+i*8; h=max(0,math.sin(min(1,max(0,t*1.6-r.random()*.4))*PI))*r.randint(22,52)
        line(d,[(x,G),(x+math.sin(t*9+i)*5,G-h*.6),(x+math.sin(t*7+i)*8,G-h)],DT,3)
        for k in (-3,0,3): d.line((x+math.sin(t*7+i)*8,G-h,x+k+math.sin(t*7+i)*8,G-h-6),fill=T)
        u=(t*1.8+i/9)%1
        if t>.5: dot(d,x+(B[0]-x)*u,G-h+(B[1]-G+h)*u,2,T)
def execution_strike(d,t,r):
    g=min(1,t*2.2)
    for x in (P[0]-22,P[0]+22): line(d,[(x,G),(x,G-70*g)],BARK,4)
    y=8+max(0,t-.55)*400; y=min(G-8,y)
    poly(d,[(P[0]-20,y-12),(P[0]+20,y-12),(P[0]+20,y-2),(P[0]-20,y+10)],IRON)
    d.line((P[0]-20,y+9,P[0]+20,y-2),fill=WHITE,width=2); chain(d,(P[0],0),(P[0],y-12),12)
    if y>=G-8: burst(d,P[0],G-6,int((t-.7)*140),T,14)
def rending_barrage(d,t,r):
    for i in range(6):
        u=(t-i*.11)/.2
        if 0<u<1.5:
            sx,sy=(128,8+i*17) if i%2 else (0,100-i*15)
            ex=P[0]+(P[0]-sx)*.25; ey=P[1]+(P[1]-sy)*.25; g=min(1,u)
            h=(sx+(ex-sx)*g,sy+(ey-sy)*g)
            chain(d,(sx,sy),h,14); poly(d,[(h[0],h[1]-6),(h[0]+5,h[1]),(h[0],h[1]+6),(h[0]-5,h[1])],AM)
            if u>.8: burst(d,*P,14+i*2,WHITE,6)
def world_breaker(d,t,r):
    g=min(1,t*1.8); x=P[0]
    d.ellipse((x-52*g,G-14*g,x+52*g,G+16*g),fill=INK,outline=T,width=2)
    bell(d,96,-60+g*62,2.4,math.sin(t*20)*14)
    if t>.45:
        u=(t-.45)/.55
        for m,c in ((34,a(DT,190)),(20,T),(6,WHITE)):
            w=m*math.sin(min(1,u*1.3)*PI)
            d.polygon([(x-w,G),(x-w*.6,0),(x+w*.6,0),(x+w,G)],fill=c)
        for i in range(8): skull(d,x+math.sin(i*2+t*11)*34,G-((u*1.7+i/8)%1)*90,.8)
def threefold_toll(d,t,r):
    for i,(x,y) in enumerate(((22,6),(48,0),(76,6))):
        u=t*1.5-i*.22
        if u>0:
            bell(d,x,y,.9,math.sin(u*18)*35)
            for k in range(3): ring(d,x,y+14,(u-.15-k*.13)*95,(T,AM,WHITE)[i],2)
def badajo(d,t,r):
    q=2.8-min(1,max(0,t-.15)*1.7)*2.5; x=P[0]+10+math.cos(q)*70; y=-6+math.sin(q)*78
    bell(d,96,-8,1.6,math.degrees(q)-90)
    chain(d,(96,18),(x,y),22,BR); dot(d,x,y,13,IRON); dot(d,x-3,y-4,5,BR); skull(d,x,y+1,1)
    if .4<t<.85: burst(d,*P,int((t-.4)*110),AM,16); cracks(d,P[0],int((t-.4)*130),T,r)
def awakening(d,t,r):
    x,y=96,54
    if t<.55:
        g=t/.55
        for i in range(8):
            q=i*PI/4+g*2; chain(d,(x+math.cos(q)*130,y+math.sin(q)*90),(x+math.cos(q)*(80-70*g),y+math.sin(q)*(50-44*g)),18)
        bell(d,x,y-22,.6+g*1.6,math.sin(g*g*40)*20)
    else:
        u=(t-.55)/.45
        for i in range(4): ring(d,x,y,(u*1.6-i*.15)*130,T if i%2 else AM,4-i//2,.7)
        for i in range(30):
            q=r.random()*6.283; k=r.randint(40,150)*u
            poly(d,[(x+math.cos(q)*k,y+math.sin(q)*k+j) for j in (-3,3)]+[(x+math.cos(q)*k+6,y+math.sin(q)*k)],BR)
        for i,o in enumerate((-30,0,30)): skull(d,x+o*min(1,u*2),y-4-(i==1)*12,2.4*min(1,u*2.5))

FX={'drowned-toll':(drowned_toll,.45),'chain-requiem':(chain_requiem,.6),'threefold-toll':(threefold_toll,.6),
 'badajo-del-pozo':(badajo,.55),'sacristan-splinter-rain':(splinter_rain,.6),'sacristan-sapping-pulse':(sapping_pulse,.6),
 'sacristan-sweeping-arc':(sweeping_arc,.45),'sacristan-crushing-impact':(crushing_impact,.55),
 'sacristan-phase-two-draining-mist':(draining_mist,.5),'sacristan-phase-two-execution-strike':(execution_strike,.7),
 'sacristan-phase-two-rending-barrage':(rending_barrage,.7),'sacristan-phase-two-world-breaker':(world_breaker,.5),
 'sacristan-awakening':(awakening,.55)}
for name,(fn,hit) in FX.items():
    sheet=Image.new('RGBA',(W*N,H))
    for f in range(N):
        t=f/(N-1); im=Image.new('RGBA',(W,H),(3,12,16,int(150*min(1,(f+1)/3,(N-f)/3))))
        layer=Image.new('RGBA',(W,H)); fn(ImageDraw.Draw(layer),t,random.Random(7)); im.alpha_composite(layer)
        if 0<=t-hit<.07: im.alpha_composite(Image.new('RGBA',(W,H),(200,255,240,130)))
        sheet.paste(im,(f*W,0))
    sheet.save(f'sprites/boss-fx/{name}.png',optimize=True)

src='sprites/monsters/bosses/round-20-phase-2.png'; base='sprites/monsters/bosses/round-20-phase-2-base.png'
if not os.path.exists(base): shutil.copy(src,base)
body=Image.open(base).convert('RGBA'); frames=[]
mask=body.getchannel('A').point(lambda v:255 if v>60 else 0)
rim=ImageChops.subtract(mask.filter(ImageFilter.MaxFilter(13)),mask)
for f in range(8):
    p=f/8; out=Image.new('RGBA',body.size)
    under=Image.new('RGBA',(216,288)); d=ImageDraw.Draw(under)
    d.ellipse((35,262,195,284),fill=a(DT,170))
    for i in range(2): ring(d,115,273,35+((p+i/2)%1)*55,a(T,int(220*(1-(p+i/2)%1))),1,.15)
    for x,y in ((100,81),(120,81),(142,75)):
        for k in range(7):
            u=(p+k/7)%1; dot(d,x+math.sin(u*9+x)*4,y-u*34,4*(1-u),a(T,int(235*(1-u))))
    out.alpha_composite(under.resize(body.size,0))
    glow=Image.new('RGBA',body.size,a(T,int(150+90*math.sin(p*2*PI)))); glow.putalpha(ImageChops.multiply(rim,glow.getchannel('A')))
    out.alpha_composite(glow); out.alpha_composite(body)
    top=Image.new('RGBA',(216,288)); d=ImageDraw.Draw(top)
    for x,y in ((386,357),(416,358),(462,358),(497,358),(557,335),(590,337)):
        dot(d,x/4,y/4,2,T); d.point((x//4,y//4),fill=WHITE)
    dot(d,51,99,3+2*math.sin(p*2*PI),a(AM,220)); ring(d,51,99,8+p*30,a(AM,int(230*(1-p))),1,.8)
    for i in range(7):
        u=(p+i*.37)%1; d.line((30+i*7,108+u*40,30+i*7,111+u*40),fill=a(T,int(255*(1-u))))
    out.alpha_composite(top.resize(body.size,0)); frames.append(out)
frames[0].save(src,save_all=True,append_images=frames[1:],duration=110,loop=0,disposal=1,blend=0)
frames[2].resize((432,576),0).save('/home/claude/p.png')
