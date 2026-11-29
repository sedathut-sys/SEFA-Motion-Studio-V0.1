import json,subprocess,array,math,wave,hashlib,pathlib
out=pathlib.Path('out');p=out/'mixed/final.mp4';raw=out/'mixed/raw.mp4';wav=out/'mixed/audio.wav'
def ff(*a):return subprocess.check_output(['ffmpeg','-v','error',*map(str,a)])
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
d=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-of','json',str(p)]));v=next(s for s in d['streams'] if s['codec_type']=='video');a=next(s for s in d['streams'] if s['codec_type']=='audio')
assert (v['codec_name'],v['width'],v['height'],v['r_frame_rate'],int(v['nb_frames']))==('h264',1920,1080,'12/1',24)
assert (a['codec_name'],int(a['channels']),int(a['sample_rate']))==('aac',2,48000)
assert all(abs(float(s['duration'])-2)<.025 and abs(float(s['start_time']))<.001 for s in (v,a))
h=lambda f:ff('-i',f,'-map','0:v:0','-c','copy','-f','hash','-hash','sha256','-')
assert h(p)==h(raw)
with wave.open(str(wav),'rb') as w:
 assert (w.getnchannels(),w.getframerate(),w.getnframes())==(2,48000,96000)
 x=array.array('h',w.readframes(w.getnframes()))
y=array.array('f',ff('-i',p,'-map','0:a:0','-f','f32le','-'));cor=[]
for c in (0,1):
 u=x[c::2];z=y[c:len(x):2];assert len(u)==len(z)
 r=sum(i*j for i,j in zip(u,z))/math.sqrt(sum(i*i for i in u)*sum(j*j for j in z));assert r>.95 and max(map(abs,z))<1;cor.append(r)
# Detect encoded marker at its known center, not just container duration.
pixels=ff('-i',p,'-vf','crop=2:2:1724:944','-pix_fmt','rgb24','-f','rawvideo','-')
assert len(pixels)==24*12
marker=[i for i in range(24) if pixels[i*12]>180 and pixels[i*12+1]<70 and pixels[i*12+2]>180]
assert marker==[12,13],marker
onset=next(i//2 for i,vv in enumerate(y) if abs(vv)>.015)
assert abs(onset/48000-1)<.025,onset
for name,n in [('legacy',4),('three',12),('blender',20)]:
 subprocess.run(['ffmpeg','-v','error','-y','-i',str(p),'-vf',f'select=eq(n\\,{n})','-frames:v','1',str(out/(name+'.png'))],check=True)
m=json.loads((out/'blender-cache/manifest.json').read_text());assert len(m['entries'])==1 and m['entries'][0]['source']==12
e=m['entries'][0];assert sha(out/'blender-cache'/e['file'])==e['sha256']
result={'video':{'width':1920,'height':1080,'fps':12,'frames':24,'duration':2,'bytes':p.stat().st_size,'sha256':sha(p),'streamHash':h(p).decode().strip(),'correlation':cor,'markerFrames':marker,'audioOnsetSeconds':onset/48000},'cycles':e,'queue':json.loads((out/'queue.json').read_text()),'memory':json.loads((out/'memory-check.json').read_text())}
(out/'rc1-verification.json').write_text(json.dumps(result,indent=2));print('SEFA_RC1 '+json.dumps(result))
