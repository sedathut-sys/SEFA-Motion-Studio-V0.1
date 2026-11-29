import subprocess,json,hashlib,struct
p='out/render/export/final.mp4'
def run(*args):return subprocess.check_output(args)
meta=json.loads(run('ffprobe','-v','error','-show_streams','-of','json',p))
v=next(x for x in meta['streams'] if x['codec_type']=='video');a=next(x for x in meta['streams'] if x['codec_type']=='audio')
assert (v['width'],v['height'],int(v['nb_frames']),v['codec_name'],a['codec_name'],a['channels'])==(1280,720,12,'h264','aac',2)
rgb=run('ffmpeg','-v','error','-i',p,'-f','rawvideo','-pix_fmt','rgb24','-')
stride=1280*720*3
assert len(rgb)==stride*12
def pixel(f,x,y):
 i=f*stride+(y*1280+x)*3;return tuple(rgb[i:i+3])
g=pixel(0,400,360);r=pixel(0,880,360);b=pixel(11,880,360)
assert g[1]>g[0]+50 and g[1]>g[2]+50,(g,r,b)
assert r[0]>r[1]+50 and r[0]>r[2]+50 and b[2]>b[0]+50 and b[2]>b[1]+50,(g,r,b)
pcm=run('ffmpeg','-v','error','-i',p,'-map','0:a:0','-f','s16le','-')
samples=struct.unpack('<'+'h'*(len(pcm)//2),pcm)
assert max(abs(x) for x in samples)>1000
out={'frames':12,'width':1280,'height':720,'pixels':{'image':g,'video_start':r,'video_end':b},'audio_peak':max(abs(x) for x in samples),'sha256':hashlib.sha256(open(p,'rb').read()).hexdigest()}
open('out/media-verification.json','w').write(json.dumps(out,indent=2));print('SEFA_RC3A '+json.dumps(out))
