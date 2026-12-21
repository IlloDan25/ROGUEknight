"""Lote 6: Oráculo de los Párpados Cosidos (ataques, transformación y fase 2)."""
exec(open('scripts/generate_boss_fx_custodia.py').read().split('def root_snare')[0])
from PIL import ImageFilter, ImageChops
import shutil
AU=(240,200,100,255); CY=(70,235,230,255); IV=(230,218,188,255); NV=(36,26,66,255); RD=(190,40,60,255); STL=(190,200,215,255); PI=math.pi
def eye(d,x,y,w,o,iris=CY):
    h=max(.6,w*.55*o)
    top=[(x+w*(i/6-1),y-h*math.sin(i*PI/12)) for i in range(13)]; bot=[(x+w*(1-i/6),y+h*math.sin(i*PI/12)) for i in range(13)]
    d.polygon(top+bot,fill=IV,outline=INK)
    if o>.25:
        R=min(h*.8,w*.4); dot(d,x,y,R,iris); dot(d,x,y,R*.45,NV); d.point((x-1,y-1),fill=WHITE)
    else:
        for i in range(-3,4): d.line((x+i*w/4,y-3,x+i*w/4+2,y+3),fill=RD)
def needle(d,x,y,q,l,c=STL):
    u,s=math.cos(q),math.sin(q); d.line((x,y,x-u*l,y-s*l),fill=INK,width=3); d.line((x,y,x-u*l,y-s*l),fill=c,width=1)
    dot(d,x-u*l,y-s*l,1,AU)
def thread(d,p0,p1,ph,amp=6,c=AU,w=1):
    d.line([(p0[0]+(p1[0]-p0[0])*i/20,p0[1]+(p1[1]-p0[1])*i/20+math.sin(i*.8+ph)*amp*math.sin(i*PI/20)) for i in range(21)],fill=c,width=w)

def stitched_gaze(d,t,r):
    o=min(1,max(0,(t-.3)*4)); eye(d,126,30,26,o)
    if t>.55:
        for w,c in ((15,a(CY,150)),(7,CY),(2,WHITE)): d.line((126,30,P[0],P[1]),fill=c,width=w)
        burst(d,*P,int((t-.55)*90),CY,12)
def nail_rain(d,t,r):
    for i in range(24):
        x=r.randint(8,104); u=(t-r.random()*.6)/.28; e=(x,G-r.randint(0,10))
        if 0<u<1: needle(d,e[0]+20*(1-u),-4+u*(e[1]+4),PI*.6,20)
        elif u>=1: needle(d,*e,PI*.6,13); thread(d,e,P,i+t*9,3,a(RD,220)) if t>.75 else None
def splinter_rain(d,t,r):
    for i in range(26):
        u=(t-i*.022)/.3; q=i*2.4
        if 0<u<1.2:
            k=70*(1-min(1,u))+4; needle(d,P[0]+math.cos(q)*k,P[1]+math.sin(q)*k*.8,q+PI,14)
            if u>1: dot(d,*P,3,WHITE)
def sapping_pulse(d,t,r):
    for i in range(7):
        x=P[0]+math.cos(PI+i*PI/6)*46; y=P[1]+math.sin(PI+i*PI/6)*44
        o=min(1,max(0,t*3-i*.2)); eye(d,x,y,9,o)
        if o>=1: thread(d,P,(x,y),t*20+i,4,CY)
    for i in range(3):
        R=((t*1.5+i/3)%1)*40; d.ellipse((B[0]-40+R,B[1]-40+R,B[0]+40-R,B[1]+40-R),outline=AU)
def sweeping_arc(d,t,r):
    x=140-t*160
    for i in range(6):
        thread(d,(x+i*5,-2),(x-i*4+10,H),t*14+i,9,(AU,IV,CY)[i%3],2 if i%3==0 else 1)
    needle(d,x-4,P[1],PI,46)
    if .4<t<.8: d.line((P[0]-34,P[1]+14,P[0]+34,P[1]-14),fill=WHITE,width=4)
def crushing_impact(d,t,r):
    x=P[0]; y=min(P[1],-30+t*t*380)
    for k in range(12):
        q=k*PI/6+t*3; needle(d,x+math.cos(q)*34,y+math.sin(q)*34*.45,q,11)
    d.ellipse((x-26,y-13,x+26,y+13),outline=AU,width=4); eye(d,x,y,14,1,RD)
    if y>=P[1]:
        u=t-.52; cracks(d,x,int(u*130),AU,r)
        for i in range(2): d.ellipse((x-u*(170+i*60),G-u*40,x+u*(170+i*60),G+u*40),outline=(WHITE,CY)[i],width=2)
def draining_mist(d,t,r):
    for i in range(9):
        q=i*.7; u=min(1,t*1.8); start=(B[0]+r.randint(-20,30),r.randint(8,100))
        end=(start[0]+(P[0]-start[0])*u,start[1]+(P[1]-start[1])*u)
        thread(d,start,end,t*12+i,9,a(NV,255),3); thread(d,start,end,t*12+i,9,CY)
        v=(t*1.7+i/9)%1
        if t>.45: dot(d,P[0]+(start[0]-P[0])*v,P[1]+(start[1]-P[1])*v,2,RD)
def execution_strike(d,t,r):
    x=P[0]; o=min(20,t*60) if t<.6 else max(0,20-(t-.6)*200)
    for s in (-1,1):
        line(d,[(x-34,P[1]+s*o),(x+4,P[1]),(x+52,P[1]-s*o*1.4)],STL,4)
        d.ellipse((x+50,P[1]-s*o*1.4-8,x+66,P[1]-s*o*1.4+8),outline=AU,width=3)
    thread(d,(x-30,-4),(x-30,G),t*20,5,RD,2 if t<.68 else 0) if t<.68 else burst(d,x-30,P[1],int((t-.68)*160),RD,14)
def rending_barrage(d,t,r):
    for i in range(10):
        u=(t-i*.075)/.15
        if 0<u<1.5:
            y=r.randint(42,94); x=148-min(1,u)*150+r.randint(-8,8)
            needle(d,x,y,PI,34); thread(d,(x+34,y),(148,y-10),u*6,5,RD)
            if .7<u: burst(d,P[0],y,9,WHITE,5)
def world_breaker(d,t,r):
    o=min(1,max(0,(t-.2)*2.6)); eye(d,96,34,64,o)
    if t>.55:
        u=(t-.55)/.45
        for i in range(11):
            x=i*13-10; d.polygon([(96,40),(x,H),(x+7,H)],fill=(WHITE,CY,AU)[i%3])
        cracks(d,P[0],int(u*120),CY,r); burst(d,96,34,int(u*130),WHITE,20)
def unthreaded(d,t,r):
    g=min(1,t*1.6)
    for i in range(9):
        x=8+i*14; cut=t>.55+i*.025
        if cut: thread(d,(x,0),(x+math.sin(i)*12,30),t*18,4); thread(d,(x-10,H),(x,58+t*20),t*15+i,4,RD)
        else: thread(d,(x,0),(x,H*g),t*10+i,2)
    if t>.55: d.line((0,96,140*min(1,(t-.55)*4),96-140*min(1,(t-.55)*4)*.6),fill=WHITE,width=3)
def futureless_sun(d,t,r):
    g=min(1,t*1.7); x=96-(96-P[0])*max(0,t-.6)*2.5; y=30+max(0,t-.6)*100; R=4+22*g
    for i in range(16):
        q=i*PI/8+t*3; needle(d,x+math.cos(q)*(R+16),y+math.sin(q)*(R+16),q,13,AU)
    dot(d,x,y,R+4,AU); dot(d,x,y,R,INK); eye(d,x,y,R*.8,g,RD)
    if t>.78: burst(d,*P,int((t-.7)*220),AU,18)
def awakening(d,t,r):
    x,y=96,52
    if t<.55:
        g=t/.55; eye(d,x,y,30+g*30,0)
        for i in range(12):
            e=(x+math.cos(i*PI/6)*120,y+math.sin(i*PI/6)*70)
            if i>g*14-2: thread(d,(x+math.cos(i*PI/6)*30,y+math.sin(i*PI/6)*12),e,t*30+i,3,RD,2)
    else:
        u=(t-.55)/.45
        for i in range(24):
            q=i*PI/12+u; d.polygon([(x,y),(x+math.cos(q)*180,y+math.sin(q)*180),(x+math.cos(q+.09)*180,y+math.sin(q+.09)*180)],fill=a((AU,CY)[i%2],200*(1-u*.6)))
        eye(d,x,y,60,min(1,u*3))
        for i in range(8):
            q=i*PI/4-u*2; eye(d,x+math.cos(q)*90*min(1,u*1.5),y+math.sin(q)*42*min(1,u*1.5),9,min(1,u*2))

FX={'stitched-gaze':(stitched_gaze,.55),'nail-rain':(nail_rain,.55),'unthreaded-future':(unthreaded,.6),'futureless-sun':(futureless_sun,.8),
 'oraculo-splinter-rain':(splinter_rain,.6),'oraculo-sapping-pulse':(sapping_pulse,.5),'oraculo-sweeping-arc':(sweeping_arc,.55),
 'oraculo-crushing-impact':(crushing_impact,.55),'oraculo-phase-two-draining-mist':(draining_mist,.55),
 'oraculo-phase-two-execution-strike':(execution_strike,.68),'oraculo-phase-two-rending-barrage':(rending_barrage,.7),
 'oraculo-phase-two-world-breaker':(world_breaker,.55),'oraculo-awakening':(awakening,.55)}
for name,(fn,hit) in FX.items():
    sheet=Image.new('RGBA',(W*N,H))
    for f in range(N):
        t=f/(N-1); im=Image.new('RGBA',(W,H),(12,8,30,int(155*min(1,(f+1)/3,(N-f)/3))))
        layer=Image.new('RGBA',(W,H)); fn(ImageDraw.Draw(layer),t,random.Random(7)); im.alpha_composite(layer)
        if 0<=t-hit<.07: im.alpha_composite(Image.new('RGBA',(W,H),(255,250,225,125)))
        sheet.paste(im,(f*W,0))
    sheet.save(f'sprites/boss-fx/{name}.png',optimize=True)

src='sprites/monsters/bosses/round-60-phase-2.png'; base=src.replace('.png','-base.png')
if not os.path.exists(base): shutil.copy(src,base)
body=Image.open(base).convert('RGBA'); frames=[]
mask=body.getchannel('A').point(lambda v:255 if v>60 else 0)
solid=mask.filter(ImageFilter.MinFilter(13)).filter(ImageFilter.MaxFilter(13))
rim=ImageChops.subtract(solid.filter(ImageFilter.MaxFilter(9)),mask)
for f in range(8):
    p=f/8; out=Image.new('RGBA',body.size); lift=int(round(math.sin(p*2*PI)*3))*4
    back=Image.new('RGBA',(216,288)); d=ImageDraw.Draw(back)
    for i in range(18):
        q=i*PI/9+p*PI/9; d.line((101+math.cos(q)*22,77+math.sin(q)*22,101+math.cos(q)*(84+i%2*14),77+math.sin(q)*(84+i%2*14)),fill=a((CY,AU)[i%2],120))
    for i in range(6):
        q=i*PI/3+p*PI/3; eye(d,108+math.cos(q)*88,104+math.sin(q)*72,8,1 if (f+i)%8 else 0)
    out.alpha_composite(back.resize(body.size,0))
    moved=Image.new('RGBA',body.size); moved.alpha_composite(body,(0,max(0,lift+12)))
    edge=Image.new('RGBA',body.size,a(CY if f<4 else AU,255)); edge.putalpha(rim)
    out.alpha_composite(edge,(0,max(0,lift+12))); out.alpha_composite(moved)
    top=Image.new('RGBA',(216,288)); d=ImageDraw.Draw(top); oy=(lift+12)//4
    for k,(tx,ty) in enumerate(((30,40),(62,14),(150,12),(188,44),(18,96),(196,104))):
        thread(d,(101,71+oy),(tx,ty),p*2*PI+k,7,(RD,AU)[k%2])
    dot(d,101,71+oy,4+math.sin(p*2*PI),CY); dot(d,101,71+oy,2,NV); d.point((100,70+oy),fill=WHITE)
    for hx,hy in ((48,144),(158,147)):
        dot(d,hx,hy+oy,3,a(CY,230))
        for k in range(4):
            u=(p+k/4)%1; d.point((hx+math.sin(u*9)*4,hy+oy-u*24),fill=CY)
    out.alpha_composite(top.resize(body.size,0)); frames.append(out)
frames[0].save(src,save_all=True,append_images=frames[1:],duration=120,loop=0,disposal=1,blend=0)
frames[1].resize((432,576),0).save('/home/claude/p.png')
