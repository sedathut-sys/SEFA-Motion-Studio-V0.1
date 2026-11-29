import json,subprocess,array,math,wave,hashlib,pathlib
from PIL import Image,ImageChops,ImageStat,ImageDraw
out=pathlib.Path('out');p=out/'motion/final.mp4';raw=out/'motion/raw.mp4';wav=out/'motion/audio.wav'
def ff(*a):return subprocess.check_output(['ffmpeg','-v','error',*map(str,a)])
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
d=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-of','json',str(p)]));v=next(s for s in d['streams'] if s['codec_type']=='video');a=next(s for s in d['streams'] if s['codec_type']=='audio')
assert (v['codec_name'],v['width'],v['height'],v['r_frame_rate'],int(v['nb_frames']))==('h264',1280,720,'12/1',12)
assert (a['codec_name'],int(a['channels']),int(a['sample_rate']))==('aac',2,48000)
assert all(abs(float(s['duration'])-1)<.025 and abs(float(s['start_time']))<.001 for s in (v,a))
h=lambda f:ff('-i',f,'-map','0:v:0','-c','copy','-f','hash','-hash','sha256','-')
assert h(p)==h(raw)
with wave.open(str(wav),'rb') as w:
 assert (w.getnchannels(),w.getframerate(),w.getnframes())==(2,48000,48000)
 x=array.array('h',w.readframes(w.getnframes()))
y=array.array('f',ff('-i',p,'-map','0:a:0','-f','f32le','-'));cor=[]
for c in (0,1):
 u=x[c::2];z=y[c:len(x):2];assert len(u)==len(z)
 r=sum(i*j for i,j in zip(u,z))/math.sqrt(sum(i*i for i in u)*sum(j*j for j in z));assert r>.95 and max(map(abs,z))<1;cor.append(r)
pixels=ff('-i',p,'-vf','crop=2:2:1178:668','-pix_fmt','rgb24','-f','rawvideo','-')
assert len(pixels)==12*12
marker=[i for i in range(12) if pixels[i*12]>180 and pixels[i*12+1]<70 and pixels[i*12+2]>180]
assert marker==[6,7],marker
onset=next(i//2 for i,vv in enumerate(y) if abs(vv)>.015);assert abs(onset/48000-.5)<.025,onset
cache=out/'blender-cache';m=json.loads((cache/'manifest.json').read_text());es=sorted(m['entries'],key=lambda e:e['source']);assert [e['source'] for e in es]==list(range(12));assert len({e['sha256'] for e in es})==12
diff=[];alpha=[];prev=None;thumbs=[]
for e in es:
 f=cache/e['file'];assert sha(f)==e['sha256'];im=Image.open(f);im.load();assert im.size==(1280,720) and im.mode=='RGBA'
 # Exact opaque coverage including corners, before compositing. No exposed transparent backdrop.
 hist=im.getchannel('A').histogram();alpha.append(sum(hist[:255]));assert alpha[-1]==0,(e['source'],alpha[-1])
 rgb=im.convert('RGB')
 if prev is not None:diff.append(sum(ImageStat.Stat(ImageChops.difference(prev,rgb)).mean)/3)
 prev=rgb
 if e['source'] in [0,3,6,9,11]:thumbs.append((e['source'],rgb.copy()))
assert min(diff)>.05
# Decode all encoded frames and compare actual variation.
video=ff('-i',p,'-pix_fmt','rgb24','-f','rawvideo','-');size=1280*720*3;assert len(video)==12*size
encoded=[Image.frombytes('RGB',(1280,720),video[i*size:(i+1)*size]) for i in range(12)]
encodedDiff=[sum(ImageStat.Stat(ImageChops.difference(encoded[i-1],encoded[i])).mean)/3 for i in range(1,12)];assert min(encodedDiff)>.05
for i in [0,6,11]:encoded[i].save(out/f'video-{i}.png')
sheet=Image.new('RGB',(960,2*290),'#101620');draw=ImageDraw.Draw(sheet)
for i,(n,im) in enumerate(thumbs):
 im.thumbnail((320,260));x=i%3*320;y=i//3*290;sheet.paste(im,(x,y));draw.text((x+8,y+im.height+8),f'Cycles source {n}',fill='white')
sheet.save(out/'motion-sheet.png')
before=Image.open(out/'three-open/frame.png').convert('RGB');after=Image.open(out/'three-fixed/frame.png').convert('RGB');assert before.size==after.size==(1280,720)
comparison=Image.new('RGB',(1280,360));comparison.paste(before.resize((640,360)),(0,0));comparison.paste(after.resize((640,360)),(640,0));comparison.save(out/'studio-comparison.png')
result={'video':{'width':1280,'height':720,'fps':12,'frames':12,'duration':1,'bytes':p.stat().st_size,'sha256':sha(p),'streamHash':h(p).decode().strip(),'correlation':cor,'markerFrames':marker,'audioOnsetSeconds':onset/48000},'sources':es,'alphaNonOpaquePixels':alpha,'adjacentSourceRgbMean':diff,'adjacentEncodedRgbMean':encodedDiff,'conditions':json.loads((out/'conditions.json').read_text()),'queue':json.loads((out/'queue.json').read_text())}
(out/'motion-verification.json').write_text(json.dumps(result,indent=2));print('SEFA_RC2C '+json.dumps({**result,'sources':len(es),'conditions':{k:v for k,v in result['conditions'].items() if k not in ['original','threeOriginal']}}))
