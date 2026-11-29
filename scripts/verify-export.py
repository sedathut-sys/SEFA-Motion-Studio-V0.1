import json,subprocess,array,math,wave,hashlib,pathlib,struct,zlib
out=pathlib.Path('out')
def ff(*args):return subprocess.check_output(['ffmpeg','-v','error',*map(str,args)])
def hashfile(p):return hashlib.sha256(p.read_bytes()).hexdigest()
png=out/'4k-still/frame.png';b=png.read_bytes()
assert b[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack('>II',b[16:24])==(3840,2160)
pos=8;data=b''
while pos<len(b):
 n=struct.unpack_from('>I',b,pos)[0];t=b[pos+4:pos+8];v=b[pos+8:pos+8+n];c=struct.unpack_from('>I',b,pos+8+n)[0];assert zlib.crc32(t+v)&0xffffffff==c
 if t==b'IDAT':data+=v
 pos+=n+12
assert len(zlib.decompress(data))>3840*2160
p=out/'1080p-video/final.mp4';raw=out/'1080p-video/raw.mp4';wav=out/'1080p-video/audio.wav'
d=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-of','json',str(p)]));v=next(s for s in d['streams'] if s['codec_type']=='video');a=next(s for s in d['streams'] if s['codec_type']=='audio')
assert (v['codec_name'],v['width'],v['height'],v['r_frame_rate'],int(v['nb_frames']))==('h264',1920,1080,'24/1',24)
assert (a['codec_name'],int(a['channels']),int(a['sample_rate']))==('aac',2,48000)
assert all(abs(float(s['duration'])-1)<.025 and abs(float(s['start_time']))<.001 for s in (v,a))
h=lambda f:ff('-i',f,'-map','0:v:0','-c','copy','-f','hash','-hash','sha256','-')
assert h(p)==h(raw)
with wave.open(str(wav),'rb') as w:
 assert (w.getnchannels(),w.getframerate(),w.getnframes())==(2,48000,48000)
 x=array.array('h',w.readframes(w.getnframes()))
y=array.array('f',ff('-i',p,'-map','0:a:0','-f','f32le','-'));cor=[]
for c in (0,1):
 u=x[c::2];z=y[c:len(x):2];assert len(z)==len(u)
 r=sum(i*j for i,j in zip(u,z))/math.sqrt(sum(i*i for i in u)*sum(j*j for j in z));assert r>.95 and max(map(abs,z))<1;cor.append(r)
subprocess.run(['ffmpeg','-v','error','-xerror','-i',str(p),'-f','null','-'],check=True)
result={'still':{'width':3840,'height':2160,'bytes':len(b),'sha256':hashfile(png)},'video':{'width':1920,'height':1080,'frames':24,'fps':24,'duration':1,'bytes':p.stat().st_size,'sha256':hashfile(p),'videoStreamHash':h(p).decode().strip(),'audioCorrelation':cor,'actualVideoBitrate':v.get('bit_rate')},'queue':json.loads((out/'queue.json').read_text())}
(out/'verification.json').write_text(json.dumps(result,indent=2));print('SEFA_EXPORT '+json.dumps(result))
