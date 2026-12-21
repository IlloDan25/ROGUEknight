"""Barras de vida pixel art por boss: marco 320x40 (hueco x40-279, y14-25) y relleno."""
import math,random,os
from PIL import Image,ImageDraw
K=(10,8,14,255); PI=math.pi
def C(h,al=255): return tuple(int(h[i:i+2],16) for i in (0,2,4))+(al,)
def poly(d,p,c): d.polygon(p,fill=c,outline=K)
def dot(d,x,y,r,c): d.ellipse((x-r,y-r,x+r,y+r),fill=c,outline=K)
def rays(d,x,y,n,a,b,c,w=.2,o=0):
    for i in range(n):
        q=i*2*PI/n+o
        poly(d,[(x+math.cos(q-w)*a,y+math.sin(q-w)*a),(x+math.cos(q)*b,y+math.sin(q)*b),(x+math.cos(q+w)*a,y+math.sin(q+w)*a)],c)
def bell(d,x,y,m,a):
    poly(d,[(x-5,y-12),(x+5,y-12),(x+9,y+3),(x+14,y+9),(x-14,y+9),(x-9,y+3)],m); dot(d,x,y+13,3,a)
def eye(d,x,y,w,a,m):
    poly(d,[(x-w,y),(x-w/2,y-w/2),(x+w/2,y-w/2),(x+w,y),(x+w/2,y+w/2),(x-w/2,y+w/2)],m); dot(d,x,y,w*.38,a); d.point((x,y),fill=K)
def custodia(d,x,y,m,a):
    for s in (-1,1):
        d.line([(x,y+8),(x+s*9,y-4),(x+s*8,y-17)],fill=m,width=3); d.line([(x+s*9,y-4),(x+s*17,y-9)],fill=m,width=2)
    poly(d,[(x,y-9),(x+8,y+3),(x,y+14),(x-8,y+3)],a)
def sacristan(d,x,y,m,a): bell(d,x,y,m,a)
def sacristan2(d,x,y,m,a):
    bell(d,x,y+3,m,a)
    for o in (-10,0,10): dot(d,x+o,y-12-(o==0)*3,4,C('d8ccaa')); d.point((x+o,y-12-(o==0)*3),fill=a)
def monarca(d,x,y,m,a):
    for o,h in ((-11,14),(11,14),(0,27)): poly(d,[(x+o-6,y+12),(x+o-4,y+14-h*.7),(x+o,y+12-h),(x+o+6,y+12)],m); d.line((x+o,y+10,x+o,y+15-h),fill=a)
def viuda(d,x,y,m,a):
    rays(d,x,y+4,7,4,18,m,.35,PI); rays(d,x,y+4,5,3,12,a,.4,PI+.3); dot(d,x,y+5,3,C('d6e8ca'))
def escriba(d,x,y,m,a):
    poly(d,[(x-12,y+16),(x-4,y-2),(x+13,y-18),(x+10,y),(x-2,y+6)],C('e2d0a4')); d.line((x-13,y+17,x+10,y-13),fill=K); dot(d,x+6,y+9,7,a); dot(d,x+6,y+9,3,m)
def oraculo(d,x,y,m,a): rays(d,x,y,12,11,19,m,.12); eye(d,x,y,13,a,C('e6dabc'))
def oraculo2(d,x,y,m,a):
    rays(d,x,y,16,12,20,a,.1,.2); eye(d,x,y,16,a,K)
    for o in (-15,15): eye(d,x+o,y-13,5,m,C('e6dabc'))
def farolero(d,x,y,m,a):
    poly(d,[(x-10,y-9),(x,y-18),(x+10,y-9)],m); d.rectangle((x-9,y-9,x+9,y+11),fill=C('16385a'),outline=K)
    poly(d,[(x,y-7),(x+5,y+4),(x,y+8),(x-5,y+4)],a); d.line((x-9,y-9,x-9,y+11),fill=m,width=2); d.line((x+9,y-9,x+9,y+11),fill=m,width=2); d.rectangle((x-12,y+11,x+12,y+15),fill=m,outline=K)
def reina(d,x,y,m,a): rays(d,x,y,12,9,20,a,.22); dot(d,x,y,11,m); dot(d,x+3,y,8,C('2e1614'))
def vigilia(d,x,y,m,a):
    rays(d,x,y,14,11,18,C('45303a'),.14); poly(d,[(x,y+19),(x-4,y+11),(x-4,y-7),(x+4,y-7),(x+4,y+11)],a); poly(d,[(x-13,y-11),(x+13,y-11),(x+13,y-7),(x-13,y-7)],m); d.rectangle((x-2,y-19,x+2,y-11),fill=m,outline=K)
def vigilia2(d,x,y,m,a):
    rays(d,x,y,9,10,20,a,.25,.3); vigilia(d,x,y,m,a); eye(d,x,y+1,10,a,C('ebdec8'))
def tarrasque(d,x,y,m,a):
    for s in (-1,1): poly(d,[(x+s*5,y-4),(x+s*19,y-9),(x+s*15,y-19),(x+s*11,y-11),(x+s*3,y-10)],C('f2a628'))
    poly(d,[(x-11,y-8),(x+11,y-8),(x+7,y+8),(x,y+17),(x-7,y+8)],m)
    for s in (-1,1): dot(d,x+s*5,y-1,2,a); poly(d,[(x+s*6,y+7),(x+s*3,y+15),(x+s*2,y+8)],C('eee0be'))
def tarrasque2(d,x,y,m,a):
    for s in (-1,1):
        poly(d,[(x+s*4,y-2),(x+s*20,y-17),(x+s*17,y-4),(x+s*20,y+2),(x+s*13,y),(x+s*12,y+8),(x+s*5,y+4)],C('eee0be'))
        poly(d,[(x+s*2,y-8),(x+s*9,y-19),(x+s*7,y-7)],m)
    dot(d,x,y-2,7,C('eee0be')); d.point([(x-3,y-3),(x+3,y-3)],fill=a); dot(d,x,y+11,5,K); dot(d,x,y+11,2,a)
# id: (emblema, metal, acento, vida oscura, vida clara)
B={'custodia':(custodia,'63784d','95e155','24521f','a5d85a'),'sacristan':(sacristan,'8c6c3c','ffbc46','4a2c1c','d0a04c'),
'sacristan-2':(sacristan2,'2f6e6c','46e6cd','0e3c46','46d8c4'),'monarca':(monarca,'4a3c5e','ffc846','36206a','a46cf8'),
'viuda':(viuda,'55643a','cd5096','23463a','8dba55'),'escriba':(escriba,'6a5a86','c82830','17143c','5a66c8'),
'oraculo':(oraculo,'b89850','46ebe6','6a5c34','ead484'),'oraculo-2':(oraculo2,'7a3050','46ebe6','1c1450','46d0e0'),
'farolero':(farolero,'46546e','50beff','123058','8ad8ff'),'reina-brasa':(reina,'c8902c','ff7c1e','7a140c','ffb02c'),
'vigilia-roja':(vigilia,'7c7482','d7162e','4a0614','c01830'),'vigilia-roja-2':(vigilia2,'2a1a22','ff2c44','140004','ff2440'),
'tarrasque':(tarrasque,'5a2a82','ff64f0','2c0c50','9637e1'),'tarrasque-2':(tarrasque2,'b09a70','ff64f0','3a0858','ff64f0')}
os.makedirs('sprites/boss-bars',exist_ok=True)
css="""
/* BEGIN generated boss bars */
#c .final-boss-hud[data-boss] .final-boss-health-track { position: relative; overflow: visible; width: 75%; height: auto; aspect-ratio: 20 / 1; margin: 4.6% auto; padding: 0; border: 0; border-radius: 0; background: #0a080e; box-shadow: none; }
#c .final-boss-hud[data-boss] .final-boss-health-track i { display: block; height: 100%; border-radius: 0; image-rendering: pixelated; animation: boss-bar-flow 3s steps(32) infinite; }
#c .final-boss-hud[data-boss] .final-boss-health-track::after { content: ""; position: absolute; inset: -116.7% -16.67%; background: center / 100% 100% no-repeat; image-rendering: pixelated; pointer-events: none; z-index: 2; }
@keyframes boss-bar-flow { to { background-position-x: 200%; } }
@media (prefers-reduced-motion: reduce) { #c .final-boss-hud[data-boss] .final-boss-health-track i { animation: none; } }
"""
for n,(key,(fn,m,ac,lo,hi)) in enumerate(B.items()):
    m,ac,lo,hi=C(m),C(ac),C(lo),C(hi)
    im=Image.new('RGBA',(320,40)); d=ImageDraw.Draw(im)
    for y0 in (10,26):
        d.rectangle((34,y0,286,y0+3),fill=m,outline=K)
        for x in range(52,276,28):
            v=-1 if y0==10 else 1; cy=y0+1+v*2; c=ac if (x//28)%2 else m; k=key.split('-')[0]
            if k=='custodia': poly(d,[(x-5,cy-v),(x,cy+v*3),(x+6,cy),(x,cy-v*2)],c)
            elif k=='sacristan':
                for o in (-4,3): d.ellipse((x+o-4,cy-2,x+o+3,cy+2),outline=c)
            elif k=='monarca': poly(d,[(x-4,cy),(x,cy+v*6),(x+4,cy),(x,cy-v*2)],c)
            elif k=='viuda': d.line((x-6,y0+1,x+2,y0+1+v*7),fill=m,width=1); dot(d,x+2,cy+v*4,2,c)
            elif k=='escriba': d.line([(x-7,cy+v),(x-3,cy+v*4),(x,cy),(x+4,cy+v*3),(x+7,cy+v)],fill=c)
            elif k=='oraculo': eye(d,x,cy,5,ac,C('e6dabc'))
            elif k=='farolero':
                for q in (0,1,2): d.line((x-math.cos(q*PI/3)*4,cy-math.sin(q*PI/3)*4,x+math.cos(q*PI/3)*4,cy+math.sin(q*PI/3)*4),fill=ac)
            elif k=='reina': rays(d,x,cy,6,2,6,c,.35)
            elif k=='vigilia': poly(d,[(x-2,y0+1),(x+1,cy+v*7),(x+3,y0+1)],c)
            else: poly(d,[(x-6,y0+1),(x+3,cy+v*5),(x+3,y0+1)],c)
    poly(d,[(280,9),(292,13),(306,20),(292,27),(280,31),(284,20)],m); dot(d,292,20,3,ac)
    fn(d,22,20,m,ac)
    im.save(f'sprites/boss-bars/{key}.png')
    f=Image.new('RGBA',(64,12)); g=ImageDraw.Draw(f); r=random.Random(n)
    for y in range(12):
        t=max(0,1-abs(y-3)/8); g.line((0,y,64,y),fill=tuple(int(lo[i]+(hi[i]-lo[i])*t) for i in range(3))+(255,))
    for i in range(12):
        x=r.randint(2,58); y=r.randint(2,9); g.line((x,y,x+r.randint(1,4),y-(i%2)),fill=ac if i%2 else hi)
    f.save(f'sprites/boss-bars/{key}-fill.png')
    boss=key.removesuffix('-2'); ph='[data-phase="2"]' if key.endswith('-2') else ''
    s=f'#c .final-boss-hud[data-boss="{boss}"]{ph} .final-boss-health-track'
    css+=f'{s}::after {{ background-image: url("../sprites/boss-bars/{key}.png"); }}\n{s} i {{ background: url("../sprites/boss-bars/{key}-fill.png") 0 0 / auto 100% repeat-x !important; }}\n'
css += "/* END generated boss bars */\n"
path='css/game-ui.css'
with open(path, encoding='utf-8') as file:
    current=file.read()
start='/* BEGIN generated boss bars */'
end='/* END generated boss bars */'
if start in current and end in current:
    start_index=current.index(start)
    end_index=current.index(end, start_index)+len(end)
    current=current[:start_index].rstrip()+'\n'+css.strip()+'\n'+current[end_index:].lstrip()
else:
    current=current.rstrip()+'\n'+css.strip()+'\n'
with open(path, 'w', encoding='utf-8') as file:
    file.write(current)
