import numpy as np,soundfile as sf,json,subprocess,os,librosa
from piper import PiperVoice, SynthesisConfig
V=PiperVoice.load('vits-piper-pl_PL-gosia-medium/pl_PL-gosia-medium.onnx')
class T_:
    def generate(s,x,sid,speed):
        class R: pass
        R.samples=np.concatenate([c.audio_float_array for c in V.synthesize(x,SynthesisConfig(length_scale=1/speed,noise_scale=.6,noise_w_scale=.7))]); return R
T=T_()
K={
'gora':'Ręce do góry!','prawo':'Ręka do góry!','lewo':'Druga ręka do góry!','reka':'Podnieś rękę!','boki':'Ręce na boki!','klask':'Klaszcz w ręce!','dol':'Zrób przysiad!','skok':'Podskocz wysoko!',
'super':'Super!','brawo':'Brawo, brawo!','pieknie':'Pięknie tańczysz!','hurra':'Świetnie!','ekstra':'Bardzo dobrze!','koniec':'Koniec! Brawo, świetna zabawa!',
'patrz':'Patrz uważnie!','teraz':'A teraz ty!','dalej':'Brawo! Dokładamy nową figurę.','jeszcze':'Nie szkodzi. Popatrz jeszcze raz.',
'i_taniec':'Rób to samo co ja! Pomarańczowa i niebieska rękawiczka pokażą, gdzie dać ręce.','i_uklad':'Zapamiętaj, co zatańczę, a potem powtórz!','i_rytm':'Łap nutki rękami!','i_disko':'Dyskoteka! Tańczcie, jak chcecie!',
'i_lustro':'Magiczne lustro! Zobacz, kim jesteś.','i_krzywe':'Krzywe zwierciadło! Zobacz, jak śmiesznie wyglądasz.','i_budka':'Uśmiech! Zrobimy cztery zdjęcia.','i_banki':'Przebijaj bańki rękami!','i_zniwa':'Machaj rękami i trafiaj owoce. Uważaj na kaktus!','i_bramkarz':'Jesteś bramkarzem! Zasłoń ręką kółko i zatrzymaj piłkę.','i_babajaga':'Tańcz, gdy gra muzyka. Gdy Baba Jaga patrzy, ani drgnij!','i_wyscig':'Machaj rękami! Im mocniej, tym szybciej biegnie zwierzątko.','i_czary':'Czaruj rękami w powietrzu!',
'i_ksiezniczki':'Kto się przebiera? Jedna osoba czy dwie?','buzia':'Pokaż buzię do kamery.','blizej':'Podejdź trochę bliżej.','nieruszaj':'Nie ruszaj się.','usmiech':'Uśmiechnij się!','druga':'Teraz druga osoba.','gotowe':'Wybieraj stroje!'}
import sherpa_onnx,difflib,re
P='sherpa-onnx-whisper-small/small-'; W=sherpa_onnx.OfflineRecognizer.from_whisper(encoder=P+'encoder.int8.onnx',decoder=P+'decoder.int8.onnx',tokens=P+'tokens.txt',language='pl',task='transcribe',num_threads=1)
cz=lambda t:re.sub(r'[^a-ząćęłńóśźż ]','',t.lower()).strip()
def slysz(y):
    z=librosa.resample(y,orig_sr=22050,target_sr=16000); z=np.concatenate([np.zeros(4000),z,np.zeros(8000)]).astype('f4'); s=W.create_stream(); s.accept_waveform(16000,z); W.decode_stream(s); return s.result.text
SR=22050; A=[];M={};t=0.
for k,x in K.items():
    best=(-1,)
    for v in range(5):
        a=T.generate(x,sid=0,speed=(.93,.88,.97,.84,.9)[v]-(.04 if len(x)<22 else 0)); y=np.array(a.samples,dtype='f4'); y,_=librosa.effects.trim(y,top_db=42); y=y/abs(y).max()*.9; h=slysz(y); q=difflib.SequenceMatcher(None,cz(x),cz(h)).ratio()
        if q>best[0]: best=(q,y,h)
        if q>.97: break
    q,y,h=best; print(k,round(q,2),h); n=int(.006*SR); y[:n]*=np.linspace(0,1,n); y[-n:]*=np.linspace(1,0,n)
    M[k]=[round(t,3),round(len(y)/SR,3)]; z=np.concatenate([y,np.zeros(int(.25*SR),'f4')]); A.append(z); t+=len(z)/SR; sf.write(f'g_{k}.wav',y,SR)
sf.write('glos.wav',np.concatenate(A),SR); subprocess.run(['ffmpeg','-v','error','-y','-i','glos.wav','-c:a','libmp3lame','-b:a','56k','glos.mp3']); json.dump(M,open('glos.json','w')); print(t,os.path.getsize('glos.mp3')); print({k:v[1] for k,v in M.items()})
