import subprocess,json,hashlib,struct,math,wave
from pathlib import Path
import sys
root=Path(sys.argv[1] if len(sys.argv)>1 else 'out')
p=root/'render/export/final.mp4'
def run(*args):return subprocess.check_output(args)
def require(ok,detail):
 if not ok:raise AssertionError(detail)
meta=json.loads(run('ffprobe','-v','error','-show_streams','-of','json',str(p)))
v=next(x for x in meta['streams'] if x['codec_type']=='video');a=next(x for x in meta['streams'] if x['codec_type']=='audio')
require((v['width'],v['height'],int(v['nb_frames']),v['codec_name'],a['codec_name'],a['channels'],int(a['sample_rate']))==(1280,720,12,'h264','aac',2,48000),'stream format')
require(v['avg_frame_rate']=='12/1' and all(abs(float(s['duration'])-1)<.002 and abs(float(s['start_time']))<.001 for s in (v,a)),'stream timing')
rgb=run('ffmpeg','-v','error','-xerror','-i',str(p),'-map','0:v:0','-f','rawvideo','-pix_fmt','rgb24','-')
stride=1280*720*3
require(len(rgb)==stride*12,'decoded frame count')
# The authored title overlays y=340..373. Sample interior regions above it,
# not the occluded center pixel; require color dominance across every frame.
def coverage(f,x0,x1,y0,y1,ch):
 hits=0
 for y in range(y0,y1):
  for x in range(x0,x1):
   i=f*stride+(y*1280+x)*3;c=rgb[i:i+3]
   hits+=all(c[ch]>c[k]+50 for k in range(3) if k!=ch)
 return hits/((x1-x0)*(y1-y0))
g=[coverage(f,350,450,300,330,1) for f in range(12)]
video=[coverage(f,830,930,300,330,0 if f<6 else 2) for f in range(12)]
require(min(g)>=.95 and min(video)>=.95,{'image':g,'video':video})
pcm=run('ffmpeg','-v','error','-xerror','-i',str(p),'-map','0:a:0','-f','s16le','-')
samples=struct.unpack('<'+'h'*(len(pcm)//2),pcm)
require(48000<=len(samples)//2<=49024,'decoded audio length including AAC padding')
with wave.open(str(root/'input/tone.wav'),'rb') as w:
 require((w.getnchannels(),w.getsampwidth(),w.getframerate(),w.getnframes())==(2,2,48000,48000),'source audio format')
 reference=struct.unpack('<'+'h'*96000,w.readframes(48000))
def corr(ch):
 x=reference[ch::2];y=samples[ch:96000:2];mx=sum(x)/len(x);my=sum(y)/len(y)
 return sum((i-mx)*(j-my) for i,j in zip(x,y))/math.sqrt(sum((i-mx)**2 for i in x)*sum((j-my)**2 for j in y))
correlation=[corr(0),corr(1)];peak=max(abs(x) for x in samples)
require(min(correlation)>.98 and 1000<peak<32767,{'correlation':correlation,'peak':peak})
def streamhash(file):return run('ffmpeg','-v','error','-i',str(file),'-map','0:v:0','-c','copy','-f','hash','-hash','sha256','-').decode().strip()
h=streamhash(p);require(h==streamhash(root/'render/export/raw.mp4'),'video stream changed in mux')
out={'frames':12,'width':1280,'height':720,'fps':12,'duration':1,'image_green_coverage':g,'video_expected_color_coverage':video,'audio_peak':peak,'audio_source_correlation':correlation,'audio_decoded_samples_per_channel':len(samples)//2,'video_stream_hash':h,'bytes':p.stat().st_size,'sha256':hashlib.sha256(p.read_bytes()).hexdigest()}
(root/'media-verification.json').write_text(json.dumps(out,indent=2));print('SEFA_RC3A '+json.dumps(out))
