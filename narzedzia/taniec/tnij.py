import librosa,numpy as np,soundfile as sf,subprocess,json,os
W=[('taniec','HoliznaCC0___Happy_Dance','Wesoło',1),('fajer','Fireworks','Fajerwerki',1),('groove','HoliznaCC0___Make_Funk','Groove',1),('funk','Funkeriffic','Funky',1),('wakacje','Pina_Colada','Wakacje',1),('ukulele','Happy_Whistling_Ukulele','Ukulele',1),('indie','Bollywood_Groove','Bollywood',.5),('slonce','Funshine','Słońce',1)]
O={}
for k,f,n,mul in W:
    y,sr=librosa.load(f'kand/{f}.mp3',sr=22050); H=128; o=librosa.onset.onset_strength(y=y,sr=sr,hop_length=H); t0,b=librosa.beat.beat_track(onset_envelope=o,sr=sr,hop_length=H,tightness=300); bt=b*H/sr
    # staly krok: dokladne dopasowanie siatki do uderzen
    best=(0,)
    per0=np.median(np.diff(bt))
    for per in np.linspace(per0*.985,per0*1.015,601):
        ph=np.angle(np.exp(2j*np.pi*bt/per).mean()); R=abs(np.exp(2j*np.pi*bt/per).mean())
        if R>best[0]: best=(R,per,(ph/(2*np.pi)*per)%per)
    R,per,ph=best; g=np.arange(ph,len(y)/sr-1,per)
    yb=librosa.effects.preemphasis(y); low=librosa.onset.onset_strength(S=librosa.amplitude_to_db(np.abs(librosa.stft(y,hop_length=H))[:16]),sr=sr,hop_length=H); C=librosa.feature.chroma_cqt(y=y,sr=sr,hop_length=512); 
    def wal(t,a,h): i=int(t*sr/h); return a[max(0,i-3):i+4].max()
    per_=per/mul; q=int(1/mul); acc=[]
    for s in range(4*q):  # najmocniejsza 'raz'
        gs=g[s::4*q]; zm=[np.linalg.norm(C[:,int(x*sr/512):int((x+per*2)*sr/512)].mean(1)-C[:,max(0,int((x-per*2)*sr/512)):max(1,int(x*sr/512))].mean(1)) for x in gs[2:-2]]; acc.append(np.mean([wal(x,low,H) for x in gs])/low.mean()+3*np.mean(zm))
    s=int(np.argmax(acc)); st=g[s::4*q]; rms=librosa.feature.rms(y=y,hop_length=512)[0]; N=max(64,int(round(76/per_/16))*16); D=N*per_
    w=[(rms[int(x*sr/512):int((x+D)*sr/512)].mean()+.5*rms[int(x*sr/512):int((x+4)*sr/512)].mean() if x+D<len(y)/sr-3 else -1) for x in st]; i=int(np.argmax(w)); 
    if max(w)<0: N=int((len(y)/sr-3-st[0])/per_//16*16); D=N*per_; i=0
    a=float(st[i]); X,SR=librosa.load(f'kand/{f}.mp3',sr=44100,mono=False,offset=max(0,a-.02),duration=D+.6); X=np.atleast_2d(X); p=int(.02*SR) if a>.02 else 0; n_=int(D*SR); Y=X[:,p:p+n_].copy(); cf=int(.03*SR)
    ex=X[:,p+n_:p+n_+cf]; 
    if ex.shape[1]==cf: r=np.linspace(0,1,cf); Y[:,:cf]=Y[:,:cf]*r+ex*(1-r)   # gladkie zapetlenie
    Y*=.13/np.sqrt((Y**2).mean()); Y=np.tanh(Y*1.1)/1.1; sf.write('x.wav',Y.T,SR); subprocess.run(['ffmpeg','-v','error','-y','-i','x.wav','-c:a','libmp3lame','-b:a','112k',f'm_{k}.mp3']); O[k]=dict(n=n,b=round(60/per_,3),u=N); print(k,f'zgodnosc {R:.3f} bpm {60/per_:.2f} od {a:.1f}s dl {D:.1f}s raz {np.round(acc,1)} {os.path.getsize("m_%s.mp3"%k)//1024}KB')
json.dump(O,open('muz.json','w'))
