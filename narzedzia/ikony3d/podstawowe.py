import sys;sys.path.insert(0,'/tmp/ikony3d')
from lib import *
import time
R=int(sys.argv[1]) if len(sys.argv)>1 else 256;W=sys.argv[2].split(',') if len(sys.argv)>2 else 'noga kosz siatka tenis hokej zima'.split()
for k in W:
    t=time.time();reset(R,64);studio()
    if k in('noga','kosz','siatka'):
        o={'noga':soccer,'kosz':basket,'siatka':volley}[k]();rot(o,{'noga':(12,20,8),'kosz':(14,-20,-32),'siatka':(28,12,38)}[k]);cam((0,-9,2.2),lens=120)
    if k=='tenis':
        r=racket();rot(r,(6,38,-8),(.38,.2,.42),.62);b=tennisball();rot(b,(20,30,20),(-.72,-.55,-.62),.4);cam((0,-9,.8),lens=104)
    if k=='hokej':
        s=stick();rot(s,(0,0,-18),(-.1,0,-.85),.8);p=puck();rot(p,(0,0,10),(-.5,-.95,-.95),.85);cam((0,-9,3.0),(0,0,-.12),lens=98)
    if k=='zima':
        s=skis();rot(s,(0,0,-22),(0,0,0),.76);cam((0,-9,1.2),(0,0,.1),lens=112)
    render(f'/tmp/ikony3d/b_{k}.png');print(k,round(time.time()-t,1))
