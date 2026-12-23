"""Udawany serwer Xtream Codes do prob na symulatorze. Zmyslone dane, bez prawdziwych kont.
python3 serwer.py KATALOG_Z_FILMEM PORT"""
import json,os,sys,time
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from urllib.parse import urlparse,parse_qs
D=sys.argv[1];N=int(time.time())
def movies(): return [{'stream_id':i,'name':'Film próbny %d (2025)'%i,'category_id':'1','added':str(N-i*9000),'rating':'7.%d'%(i%10),'container_extension':'mkv'} for i in range(1,30)]
def reply(q):
    a=q.get('action',[''])[0]
    if a=='':return {'user_info':{'auth':1,'status':'Active','max_connections':'1','exp_date':str(N+9**8)},'server_info':{'timestamp_now':N,'time_now':time.strftime('%Y-%m-%d %H:%M:%S',time.gmtime(N))}}
    if a.endswith('_categories'):return [{'category_id':'1','category_name':'Próba PL'}]
    if a=='get_live_streams':return [{'stream_id':100+i,'name':'Kanał %d'%i,'category_id':'1','added':str(N)} for i in range(1,12)]
    if a=='get_vod_streams':return movies()
    if a=='get_series':return [{'series_id':200+i,'name':'Serial %d'%i,'category_id':'1','last_modified':str(N)} for i in range(1,12)]
    if a=='get_vod_info':return {'info':{'plot':'Opis filmu próbnego.','duration':'00:01:00'},'movie_data':{}}
    return {'epg_listings':[]}
class H(SimpleHTTPRequestHandler):
    def do_GET(s):
        u=urlparse(s.path)
        if u.path=='/player_api.php':
            b=json.dumps(reply(parse_qs(u.query))).encode();s.send_response(200);s.send_header('Content-Type','application/json');s.send_header('Content-Length',str(len(b)));s.end_headers();s.wfile.write(b);return
        f=os.path.join(D,'kanal.ts' if u.path.startswith('/live/') else 'film.mkv')
        n=os.path.getsize(f);r=s.headers.get('Range');a=int(r.split('=')[1].split('-')[0]) if r else 0
        s.send_response(206 if r else 200);s.send_header('Content-Type','video/x-matroska');s.send_header('Accept-Ranges','bytes');s.send_header('Content-Length',str(n-a))
        if r:s.send_header('Content-Range','bytes %d-%d/%d'%(a,n-1,n))
        s.end_headers()
        try:
            with open(f,'rb') as h:
                h.seek(a)
                while True:
                    b=h.read(65536)
                    if not b:break
                    s.wfile.write(b)
        except (BrokenPipeError,ConnectionResetError):pass
ThreadingHTTPServer(('127.0.0.1',int(sys.argv[2])),H).serve_forever()
