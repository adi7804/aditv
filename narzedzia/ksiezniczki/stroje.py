import os; D='/home/claude/suknie/'; os.chdir(D)
for f in('p_glowa.py','p_czesci.py'): exec(compile(open(D+f).read(),f,'exec'))
Z_=ZLOTO; R_=[(.72,.05,.10),(.85,.35,.40),(.9,.75,.66)]
O=dict(
 zimowa=dict(kolor=(.085,.19,.37),haft='platek',nit=SREB,rece='mufka',kol='futro',pel=(.010,.022,.085),kamien='szafir'),
 balowa=dict(kolor=(.20,.006,.022),wel=1,haft='serce',rekaw='bufka',kol='wachlarz',kamien='rubin',sd=4),
 lesna=dict(kolor=(.05,.17,.075),haft='lisc',rekaw='dzwon',dekolt=1,rece='bukiet',kwiaty=[(.85,.82,.72),(.80,.45,.50),(.85,.60,.15)],pel=(.012,.045,.018),obr='zloto',kamien='szmaragd',sd=5),
 rozana=dict(kolor=(.62,.27,.30),haft='kwiat',nit=SREB,rekaw='bufka',dekolt=1,rece='bukiet',kwiaty=R_,falbany=[.36],rozeT=1,kamien='roz',sd=6),
 sloneczna=dict(kolor=(.60,.30,.03),haft='slonce',nit=(.97,.93,.85),rekaw='prosty',kol='koronka',wierzch=(.58,.27,.03),dol=(.72,.62,.42),brzeg='koronka',kamien='topaz',sd=7),
 gwiezdna=dict(kolor=(.018,.022,.10),haft='gwiazda',rekaw='dzwon',kol='stojka',pel=(.008,.008,.04),obr='zloto',kamien='ametyst',sd=8),
 krolewska=dict(kolor=(.70,.60,.42),haft='serce',rekaw='prosty',kol='futro',pel=(.24,.004,.012),kamien='rubin',sd=9),
 morska=dict(kolor=(.02,.25,.28),haft='muszla',nit=SREB,rekaw='bufka',dekolt=1,kamien='akwa',wierzch=(.03,.33,.36),dol=(.30,.55,.55),sd=10),
 motylowa=dict(kolor=(.30,.18,.50),haft='motyl',nit=SREB,rekaw='dzwon',kol='koronka',motyle=[(.45,.10,.70),(.85,.25,.55),(.15,.35,.85)],kamien='ametyst',sd=11),
 jesienna=dict(kolor=(.30,.075,.012),wel=1,haft='lisc',rekaw='prosty',dekolt=1,rece='bukiet',kwiaty=[(.75,.20,.02),(.85,.45,.05),(.45,.03,.03)],kamien='topaz',wierzch=(.24,.05,.01),dol=(.62,.38,.12),sd=12),
 biala=dict(kolor=(.72,.72,.74),haft='kwiat',nit=SREB,rekaw='bufka',kol='wachlarz',falbany=[.30,.52],kamien='akwa',sd=13),
 pawia=dict(kolor=(.01,.16,.19),haft='pioro',rekaw='dzwon',kol='stojka',wierzch=(.015,.06,.20),dol=(.02,.24,.20),brzeg='koronka',kamien='szmaragd',sd=14),
 fiolkowa=dict(kolor=(.13,.02,.20),wel=1,haft='kwiat',rekaw='bufka',kol='koronka',rece='mufka',kamien='ametyst',sd=15),
 zaczarowana=dict(kolor=(.50,.14,.34),haft='gwiazda',nit=SREB,rekaw='prosty',dekolt=1,pel=(.20,.03,.16),kamien='roz',sd=16),
)
t,n=JOB.split(':'); mel={'w':.10}
if t=='s': skora(); suknia(O[n])
if t=='w': M['wlos']=wlos('wlos',mel=.13,red=.35,rough=.28,rr=.4); skora(); fryzura(n)
if t=='k': skora(); korona(n)
if t=='n': skora(False)
exec(compile(open(D+'p_swiatlo.py').read().replace("'/home/claude/suknie/'+OUT","OUT").replace("resolution_x=1080","resolution_x=1080"),'p_swiatlo.py','exec'))
