import array, json, math, subprocess, wave
from pathlib import Path

def ff(*args):
    return subprocess.check_output(['ffmpeg','-v','error',*args])

raw='out/audio-probe.mp4'
p='out/audio-probe-synced.mp4'
d=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-show_format','-of','json',p]))
v=next(s for s in d['streams'] if s['codec_type']=='video')
a=next(s for s in d['streams'] if s['codec_type']=='audio')
assert (v['codec_name'],v['width'],v['height'],v['r_frame_rate'],int(v['nb_frames']))==('h264',640,360,'30/1',120),v
assert (a['codec_name'],int(a['channels']),int(a['sample_rate']))==('aac',2,48000),a
for s in (v,a):
    assert abs(float(s['start_time']))<.001 and abs(float(s['duration'])-4)<.002,s
assert abs(float(d['format']['duration'])-4)<.002
subprocess.run(['ffmpeg','-v','error','-xerror','-i',p,'-f','null','-'],check=True)
def video_hash(file):
    return ff('-i',file,'-map','0:v:0','-c','copy','-f','hash','-hash','sha256','-').decode().strip()
h=video_hash(raw)
assert h==video_hash(p),'Video bitstream changed'
pcm=array.array('f',ff('-i',p,'-map','0:a:0','-f','f32le','-ac','2','-ar','48000','-'))
with wave.open('public/audio-probe.wav','rb') as f:
    assert (f.getnchannels(),f.getframerate(),f.getsampwidth(),f.getnframes())==(2,48000,2,192000)
    original=array.array('h',f.readframes(f.getnframes()))
assert len(pcm)>=len(original)
correlations=[]; rms=[]; peaks=[]
for c in range(2):
    x=original[c::2]; y=pcm[c:len(original):2]
    corr=sum(a*b for a,b in zip(x,y))/math.sqrt(sum(a*a for a in x)*sum(b*b for b in y))
    level=math.sqrt(sum(b*b for b in y)/len(y)); peak=max(abs(b) for b in y)
    assert corr>.95 and level>.015 and peak<1,(c,corr,level,peak)
    correlations.append(corr); rms.append(level); peaks.append(peak)
stereo_diff=math.sqrt(sum((pcm[i]-pcm[i+1])**2 for i in range(0,len(original),2))/(len(original)//2))
assert stereo_diff>.001,stereo_diff
frames=ff('-i',p,'-vf','crop=180:180:230:78,format=rgb24','-f','rawvideo','-')
stride=180*180*3
assert len(frames)==120*stride

def ring(frame):
    data=frames[frame*stride:(frame+1)*stride]
    return sum(data[i+1]>140 and data[i+2]>150 and data[i]<120 for i in range(0,len(data),3))
beats=[ring(i) for i in range(0,120,15)]
between=[ring(i+7) for i in range(0,120,15)]
assert all(a>b for a,b in zip(beats,between)),(beats,between)
stats=json.load(open('out/audio-analysis.json'))
assert stats['samples']==192000 and len(stats['trackPeaks'])==5 and stats['rms']>.015
report={'video_bitstream_hash':h,'frames':120,'duration_seconds':4,'sample_rate':48000,'channels':2,'zero_lag_correlation':correlations,'rms':rms,'peak':peaks,'stereo_difference_rms':stereo_diff,'beat_pixels':beats,'between_beat_pixels':between,'planned_bpm':stats['plannedBpm'],'estimated_bpm':stats['estimatedBpm']}
Path('out/audio-verification.json').write_text(json.dumps(report,indent=2)+'\n')
print('PASS:',json.dumps(report))
