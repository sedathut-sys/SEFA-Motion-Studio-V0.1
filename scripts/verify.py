import json, subprocess, sys
p=sys.argv[1]
d=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-show_format','-of','json',p]))
v=next(s for s in d['streams'] if s['codec_type']=='video')
assert (v['codec_name'],v['width'],v['height'],v['r_frame_rate'])==('h264',1280,720,'30/1'),v
assert int(v['nb_frames'])==600,v
assert abs(float(d['format']['duration'])-20)<0.15,d['format']
assert any(s['codec_type']=='audio' and s['codec_name']=='aac' for s in d['streams'])
subprocess.run(['ffmpeg','-v','error','-xerror','-i',p,'-f','null','-'],check=True)
print('PASS: H264, 1280x720, 30 FPS, 600 frames, 20 seconds, AAC audio, full decode')
