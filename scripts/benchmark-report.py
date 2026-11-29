"""Verify both sampled frames per backend and summarize observed image changes.
Pillow is installed by the workflow. Image differences are not quality scores."""
import json, hashlib, pathlib, math, sys
from PIL import Image,ImageChops,ImageStat
out=pathlib.Path('out')
results={}
for name in ['legacy','three','blender']:
    ims=[];files=[]
    for f in [12,42]:
        p=out/f'{name}-{f}.png';b=p.read_bytes()
        with Image.open(p) as im:
            im.verify()
        with Image.open(p) as im:
            assert im.size==(1280,720)
            ims.append(im.convert('RGB'))
        files.append({'frame':f,'bytes':len(b),'sha256':hashlib.sha256(b).hexdigest()})
    diff=ImageChops.difference(*ims);hist=diff.histogram()
    mad=sum(ImageStat.Stat(diff).mean)/3
    # Any changed RGB channel (>8) counts as a changed pixel.
    mask=diff.point(lambda x:255 if x>8 else 0)
    bands=mask.split();changed=ImageChops.lighter(ImageChops.lighter(bands[0],bands[1]),bands[2]).histogram()[255]
    assert mad>0.1 and changed>100
    results[name]={'files':files,'meanAbsoluteRgbDifference':round(mad,4),'changedPixelPercent':round(100*changed/(1280*720),3)}
m={x:json.loads((out/f'{x}-metrics.json').read_text()) for x in ['legacy','three','cycles','composite']}
for x,v in m.items():assert v['exitCode']==0 and v['seconds']>0 and v['peakMiB']>0
engines={x:{'seconds':m[x]['seconds'],'peakMiB':m[x]['peakMiB']} for x in ['legacy','three']}
engines['blender']={'seconds':round(m['cycles']['seconds']+m['composite']['seconds'],3),'peakMiB':max(m['cycles']['peakMiB'],m['composite']['peakMiB'])}
summary={'width':1280,'height':720,'frames':[12,42],'new3dFrames':3,'reusedFrames':3,'engines':engines,'commands':m,'images':results,'notes':['Single new sample per engine; cold/warm bundling order may affect times.','Blender includes source generation and Remotion compositing sequentially.','RSS is sampled sum, shared pages may be double counted; not GPU VRAM.','Image difference measures motion/change, not quality.','Identical source values, not equivalent physical lighting or mesh tessellation.']}
(out/'benchmark.json').write_text(json.dumps(summary,indent=2));print('SEFA_BENCHMARK '+json.dumps(summary),flush=True)
