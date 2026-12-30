import sys;sys.path.insert(0,'/tmp/ikony3d')
from more import *
import time,traceback
R=int(sys.argv[1]);W=sys.argv[2].split(',') if len(sys.argv)>2 else list(M)
Z={'sanki':1.9,'curling':2.6,'wiosla':1.9,'plyw':.8,'dart':.6,'zuzel':1.0}
for k in W:
    try:
        reset(R,64);studio();M[k]();cam((0,-9,Z.get(k,1.3)),lens=104);render(f'/tmp/ikony3d/b_{k}.png');print('ok',k)
    except Exception:print('BLAD',k);traceback.print_exc()
